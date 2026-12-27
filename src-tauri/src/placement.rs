//! Keeps the widget on the desktop, and sizes the app window.

use std::error::Error;
use tauri::{Monitor, WebviewWindow};
use windows::{
    core::w,
    Win32::{
        Foundation::{HWND, LPARAM, LRESULT, POINT, WPARAM},
        Graphics::Gdi::{CreateRoundRectRgn, SetWindowRgn},
        UI::{
            Shell::{DefSubclassProc, SetWindowSubclass},
            WindowsAndMessaging::{
                FindWindowW, GetAncestor, GetWindowLongPtrW, SetWindowLongPtrW, SetWindowPos, WindowFromPoint, GA_ROOT,
                GWLP_HWNDPARENT, GWL_EXSTYLE, HWND_BOTTOM, SWP_NOACTIVATE, SWP_NOOWNERZORDER, SWP_NOZORDER, WINDOWPOS,
                WM_WINDOWPOSCHANGING, WS_EX_TOOLWINDOW,
            },
        },
    },
};

/// Logical pixels, before display scaling. The corner is also in `src/styles.css`.
const WIDGET: f64 = 300.0;
const CORNER: f64 = 46.0;
const EDGE: f64 = 16.0;

/// The app window with the empty border its shadow needs.
const APP: (f64, f64) = (1040.0, 740.0);
const APP_LARGE: (f64, f64) = (1500.0, 1080.0);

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

/// The top left corner of a square around `middle`, moved as needed to stay inside `area`.
fn fit((x, y): (i32, i32), size: i32, edge: i32, area: Area) -> (i32, i32) {
    let place = |middle: i32, start: i32, length: i32| {
        let last = (start + length - edge - size).max(start);
        (middle - size / 2).clamp((start + edge).min(last), last)
    };
    (place(x, area.x, area.width), place(y, area.y, area.height))
}

fn work_area(monitor: &Monitor) -> Area {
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
    let size = scaled(WIDGET);
    // Upper right at first: desktop icons fill up from the left.
    let (x, y) = fit(middle.unwrap_or((area.x + area.width, area.y)), size, scaled(EDGE), area);

    let handle = window.hwnd()?;
    // SAFETY: the handle belongs to a live window, and Windows owns the region once it is set.
    unsafe {
        // Owned by the desktop, the widget also stays when "Show desktop" (Win+D) hides every window.
        let desktop = FindWindowW(w!("Progman"), None).unwrap_or_default();
        SetWindowLongPtrW(handle, GWLP_HWNDPARENT, desktop.0 as isize);
        // Keeps it out of Alt+Tab.
        let style = GetWindowLongPtrW(handle, GWL_EXSTYLE);
        SetWindowLongPtrW(handle, GWL_EXSTYLE, style | WS_EX_TOOLWINDOW.0 as isize);
        SetWindowPos(handle, None, x, y, size, size, SWP_NOACTIVATE | SWP_NOZORDER)?;
        // Cut to its round corners, so icons beside them can be clicked.
        let corner = scaled(CORNER) * 2;
        SetWindowRgn(handle, Some(CreateRoundRectRgn(0, 0, size + 1, size + 1, corner, corner)), true);
    }
    Ok(())
}

pub fn middle(window: &WebviewWindow) -> tauri::Result<(i32, i32)> {
    let (position, size) = (window.outer_position()?, window.outer_size()?);
    Ok((position.x + size.width as i32 / 2, position.y + size.height as i32 / 2))
}

/// Whether any of five points spread over the widget is not covered by another window.
pub fn in_sight(window: &WebviewWindow) -> tauri::Result<bool> {
    let handle: HWND = window.hwnd()?;
    let (x, y) = middle(window)?;
    let reach = window.outer_size()?.width as i32 * 2 / 5;
    let points = [(0, 0), (reach, reach), (-reach, reach), (reach, -reach), (-reach, -reach)];
    Ok(points.iter().any(|(right, down)| {
        // SAFETY: both calls only read window handles and accept any point.
        unsafe { GetAncestor(WindowFromPoint(POINT { x: x + right, y: y + down }), GA_ROOT) == handle }
    }))
}

/// Every screen with its scaling, to notice when one is plugged in, unplugged or changed.
pub fn screens(window: &WebviewWindow) -> tauri::Result<Vec<(Area, f64)>> {
    Ok(window.available_monitors()?.iter().map(|monitor| (work_area(monitor), monitor.scale_factor())).collect())
}

/// In the middle of the screen that `beside` is on: the usual size, or as large as the screen allows.
pub fn size_app(window: &WebviewWindow, beside: &WebviewWindow, large: bool) -> Result<(), Box<dyn Error>> {
    let Some(monitor) = beside.current_monitor()?.or(window.primary_monitor()?) else {
        return Ok(());
    };
    let area = work_area(&monitor);
    let scaled = |length: f64| (length * monitor.scale_factor()).round() as i32;
    let (width, height) = if large { APP_LARGE } else { APP };
    let (width, height) = (scaled(width).min(area.width), scaled(height).min(area.height));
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
        assert_eq!(fit((900, 500), 400, 20, SCREEN), (700, 300));
    }

    #[test]
    fn moves_in_from_the_edges() {
        assert_eq!(fit((1920, 0), 375, 20, SCREEN), (1525, 20));
        assert_eq!(fit((-50, 2000), 375, 20, SCREEN), (20, 625));
    }

    #[test]
    fn works_on_a_screen_to_the_left_and_on_a_tiny_one() {
        let left = Area { x: -1280, y: 0, width: 1280, height: 680 };
        assert_eq!(fit((-100, 600), 300, 16, left), (-316, 364));
        assert_eq!(fit((100, 100), 300, 16, Area { x: 0, y: 0, width: 200, height: 200 }), (0, 0));
    }
}
