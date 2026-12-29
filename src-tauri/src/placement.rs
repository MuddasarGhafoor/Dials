//! Keeps the widget on the desktop, and sizes the other windows.

use std::{error::Error, thread, time::Duration};
use tauri::{Monitor, WebviewWindow};
use windows::{
    core::w,
    Win32::{
        Foundation::{HWND, LPARAM, LRESULT, WPARAM},
        Graphics::Gdi::{CreateRoundRectRgn, SetWindowRgn},
        System::Threading::{GetCurrentProcess, TerminateProcess},
        UI::{
            Shell::{DefSubclassProc, SetWindowSubclass},
            WindowsAndMessaging::{
                FindWindowW, GetWindowLongPtrW, IsHungAppWindow, SetWindowLongPtrW, SetWindowPos, GWLP_HWNDPARENT,
                GWL_EXSTYLE, HWND_BOTTOM, SWP_NOACTIVATE, SWP_NOOWNERZORDER, SWP_NOZORDER, WINDOWPOS, WM_WINDOWPOSCHANGING,
                WS_EX_APPWINDOW, WS_EX_TOOLWINDOW,
            },
        },
    },
};

/// Logical pixels, before display scaling. The size is also in `tauri.conf.json`.
const WIDGET: (f64, f64) = (156.0, 62.0);
const EDGE: f64 = 16.0;
/// Seconds that Dials may be stuck, on top of the five after which Windows calls it that.
const STUCK: u32 = 5;

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Area {
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
}

impl Area {
    pub fn contains(&self, (x, y): (i32, i32)) -> bool {
        (self.x..self.x + self.width).contains(&x) && (self.y..self.y + self.height).contains(&y)
    }
}

/// The top left corner of something of this size around `middle`, moved as needed to stay inside `area`.
fn fit((x, y): (i32, i32), (width, height): (i32, i32), edge: i32, area: Area) -> (i32, i32) {
    let place = |middle: i32, size: i32, start: i32, length: i32| {
        let last = (start + length - edge - size).max(start);
        (middle - size / 2).clamp((start + edge).min(last), last)
    };
    (place(x, width, area.x, area.width), place(y, height, area.y, area.height))
}

pub fn work_area(monitor: &Monitor) -> Area {
    let area = monitor.work_area();
    Area {
        x: area.position.x,
        y: area.position.y,
        width: area.size.width as i32,
        height: area.size.height as i32,
    }
}

/// Windows asks before it moves or raises a window. The answer here is always: at the very back.
unsafe extern "system" fn stay_behind(
    handle: HWND,
    message: u32,
    wparam: WPARAM,
    lparam: LPARAM,
    _id: usize,
    _data: usize,
) -> LRESULT {
    if message == WM_WINDOWPOSCHANGING {
        // SAFETY: for this message Windows passes a WINDOWPOS that may be changed.
        let change = unsafe { &mut *(lparam.0 as *mut WINDOWPOS) };
        change.hwndInsertAfter = HWND_BOTTOM;
        change.flags = (change.flags & !SWP_NOZORDER) | SWP_NOOWNERZORDER;
    }
    // SAFETY: passes on exactly what came in.
    unsafe { DefSubclassProc(handle, message, wparam, lparam) }
}

/// Keeps the widget behind every other window, also when it is clicked. Call it on the main thread.
pub fn keep_behind(window: &WebviewWindow) -> tauri::Result<()> {
    // SAFETY: the handle belongs to a live window of this thread, and the function lives as long as the program.
    let _ = unsafe { SetWindowSubclass(window.hwnd()?, Some(stay_behind), 1, 0) };
    Ok(())
}

/// The desktop owns the widget, so Windows waits for it: a stuck Dials would freeze the whole desktop.
/// Ends the program before that lasts. Rounds are saved the moment they end, so none are lost.
pub fn end_if_stuck(window: &WebviewWindow) -> tauri::Result<()> {
    // Asked for now, because asking later needs the main thread, which is the one that may be stuck.
    let handle = window.hwnd()?.0 as isize;
    thread::spawn(move || {
        let mut seconds = 0;
        while seconds < STUCK {
            thread::sleep(Duration::from_secs(1));
            // SAFETY: only asks Windows about a window, which may be gone.
            let stuck = unsafe { IsHungAppWindow(HWND(handle as *mut _)) }.as_bool();
            seconds = if stuck { seconds + 1 } else { 0 };
        }
        // SAFETY: ends this process only. A normal exit would wait for the main thread.
        let _ = unsafe { TerminateProcess(GetCurrentProcess(), 1) };
    });
    Ok(())
}

/// Takes a window out of Alt+Tab. Only lasts once the window is shown, since showing it sets its styles again.
pub fn leave_alt_tab(window: &WebviewWindow) -> tauri::Result<()> {
    let handle = window.hwnd()?;
    // SAFETY: the handle belongs to a live window, and only its styles change.
    unsafe {
        let style = GetWindowLongPtrW(handle, GWL_EXSTYLE);
        let small = (style | WS_EX_TOOLWINDOW.0 as isize) & !(WS_EX_APPWINDOW.0 as isize);
        SetWindowLongPtrW(handle, GWL_EXSTYLE, small);
    }
    Ok(())
}

/// The window of the desktop itself, or 0 while there is none. Another one comes when Explorer starts again.
pub fn desktop() -> isize {
    // SAFETY: only looks for a window.
    unsafe { FindWindowW(w!("Progman"), None) }.unwrap_or_default().0 as isize
}

/// Puts the widget on the desktop, below every window and above the wallpaper.
pub fn place_widget(window: &WebviewWindow, middle: Option<(i32, i32)>) -> Result<(), Box<dyn Error>> {
    let monitors = window.available_monitors()?;
    let remembered = middle.and_then(|middle| monitors.iter().find(|monitor| work_area(monitor).contains(middle)));
    // The remembered screen may be unplugged, so fall back to the main one.
    let main = window.primary_monitor()?;
    let Some(monitor) = remembered.or(main.as_ref()).or(monitors.first()) else {
        return Ok(());
    };

    let area = work_area(monitor);
    let scaled = |length: f64| (length * monitor.scale_factor()).round() as i32;
    let (width, height) = (scaled(WIDGET.0), scaled(WIDGET.1));
    // Upper right at first: desktop icons fill up from the left.
    let (x, y) = fit(middle.unwrap_or((area.x + area.width, area.y)), (width, height), scaled(EDGE), area);

    leave_alt_tab(window)?;
    let handle = window.hwnd()?;
    // SAFETY: the handle belongs to a live window, and Windows owns the region once it is set.
    unsafe {
        // Owned by the desktop, the widget also stays when "Show desktop" (Win+D) hides every window.
        SetWindowLongPtrW(handle, GWLP_HWNDPARENT, desktop());
        SetWindowPos(handle, None, x, y, width, height, SWP_NOACTIVATE | SWP_NOZORDER)?;
        // Cut to its round ends, so icons beside them can be clicked.
        SetWindowRgn(handle, Some(CreateRoundRectRgn(0, 0, width + 1, height + 1, height, height)), true);
    }
    Ok(())
}

pub fn middle(window: &WebviewWindow) -> tauri::Result<(i32, i32)> {
    let (position, size) = (window.outer_position()?, window.outer_size()?);
    Ok((position.x + size.width as i32 / 2, position.y + size.height as i32 / 2))
}

/// Every screen with its scaling, to notice when one is plugged in, unplugged or changed.
pub fn screens(window: &WebviewWindow) -> tauri::Result<Vec<(Area, f64)>> {
    Ok(window.available_monitors()?.iter().map(|monitor| (work_area(monitor), monitor.scale_factor())).collect())
}

/// Centers a window on the screen that `beside` is on, no larger than the screen allows.
pub fn center(window: &WebviewWindow, beside: &WebviewWindow, size: (f64, f64)) -> Result<(), Box<dyn Error>> {
    let Some(monitor) = beside.current_monitor()?.or(window.primary_monitor()?) else {
        return Ok(());
    };
    let area = work_area(&monitor);
    let scaled = |length: f64| (length * monitor.scale_factor()).round() as i32;
    let (width, height) = (scaled(size.0).min(area.width), scaled(size.1).min(area.height));
    let (x, y) = (area.x + (area.width - width) / 2, area.y + (area.height - height) / 2);
    // SAFETY: the handle belongs to a live window.
    unsafe { SetWindowPos(window.hwnd()?, None, x, y, width, height, SWP_NOACTIVATE | SWP_NOZORDER)? };
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    const SCREEN: Area = Area { x: 0, y: 0, width: 1920, height: 1020 };

    #[test]
    fn stays_where_it_was_put() {
        assert_eq!(fit((900, 500), (400, 100), 20, SCREEN), (700, 450));
    }

    #[test]
    fn moves_in_from_the_edges() {
        assert_eq!(fit((1920, 0), (235, 78), 20, SCREEN), (1665, 20));
        assert_eq!(fit((-50, 2000), (235, 78), 20, SCREEN), (20, 922));
    }

    #[test]
    fn works_on_a_screen_to_the_left_and_on_a_tiny_one() {
        let left = Area { x: -1280, y: 0, width: 1280, height: 680 };
        assert_eq!(fit((-100, 600), (300, 80), 16, left), (-316, 560));
        assert_eq!(fit((100, 100), (300, 300), 16, Area { x: 0, y: 0, width: 200, height: 200 }), (0, 0));
    }
}
