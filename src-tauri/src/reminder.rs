//! The little dial that looks over the edge of the taskbar.

use crate::placement::work_area;
use std::error::Error;
use tauri::WebviewWindow;
use windows::Win32::{
    Graphics::Gdi::{CombineRgn, CreateRectRgn, DeleteObject, SetWindowRgn, RGN_OR},
    UI::{
        Shell::{
            SHQueryUserNotificationState, QUNS_BUSY, QUNS_NOT_PRESENT, QUNS_PRESENTATION_MODE,
            QUNS_RUNNING_D3D_FULL_SCREEN,
        },
        WindowsAndMessaging::{SetWindowPos, HWND_TOPMOST, SWP_NOACTIVATE},
    },
};

/// Logical pixels, also in `remind.html`. The hands reach a little over the taskbar.
const SIZE: (f64, f64) = (250.0, 104.0);
const OVER: f64 = 8.0;
/// The part around the dial that takes clicks, from the bottom up: only looking over the edge, or fully up.
const DIAL_WIDTH: f64 = 60.0;
const PEEKING: f64 = 36.0;
const RISEN: f64 = 56.0;
/// The bubble ends this far above the bottom, and its shadow needs some room on both sides.
const BUBBLE: f64 = 48.0;
const SHADOW: f64 = 12.0;

/// "here", "busy" with something in full screen, or "away" while the computer is locked.
pub fn attention() -> &'static str {
    // SAFETY: only asks Windows for a state.
    match unsafe { SHQueryUserNotificationState() } {
        Ok(QUNS_NOT_PRESENT) => "away",
        Ok(QUNS_BUSY | QUNS_RUNNING_D3D_FULL_SCREEN | QUNS_PRESENTATION_MODE) => "busy",
        _ => "here",
    }
}

/// Puts the reminder on the upper edge of the taskbar, `spot` of the way across the main screen.
/// `bubble` is how wide its bubble is, or 0 while it only looks over the edge.
/// It never takes the keyboard, and clicks beside the dial go to whatever is below.
pub fn place(window: &WebviewWindow, spot: f64, bubble: f64) -> Result<(), Box<dyn Error>> {
    let Some(monitor) = window.primary_monitor()? else {
        return Ok(());
    };
    let area = work_area(&monitor);
    let scaled = |length: f64| (length * monitor.scale_factor()).round() as i32;
    let (width, height) = (scaled(SIZE.0), scaled(SIZE.1));
    let x = area.x + (f64::from(area.width) * spot.clamp(0.0, 1.0)).round() as i32 - width / 2;
    let y = area.y + area.height + scaled(OVER) - height;

    let handle = window.hwnd()?;
    let risen = bubble > 0.0;
    let half = scaled(DIAL_WIDTH / 2.0);
    let top = height - scaled(if risen { RISEN } else { PEEKING });
    // SAFETY: the handle belongs to a live window, and Windows owns the region once it is set.
    unsafe {
        let shape = CreateRectRgn(width / 2 - half, top, width / 2 + half, height);
        if risen {
            let half = scaled(bubble / 2.0 + SHADOW);
            let bubble = CreateRectRgn(width / 2 - half, 0, width / 2 + half, height - scaled(BUBBLE));
            CombineRgn(Some(shape), Some(shape), Some(bubble), RGN_OR);
            let _ = DeleteObject(bubble.into());
        }
        SetWindowRgn(handle, Some(shape), true);
        SetWindowPos(handle, Some(HWND_TOPMOST), x, y, width, height, SWP_NOACTIVATE)?;
    }
    Ok(())
}
