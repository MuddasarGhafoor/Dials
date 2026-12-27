//! Finds the wallpaper behind a window. The pages draw it blurred, which makes the glass.

use crate::placement::Area;
use serde::Serialize;
use std::{fs, path::PathBuf, time::UNIX_EPOCH};
use windows::{
    core::{Result, PCWSTR, PWSTR},
    Win32::{
        System::Com::{CoCreateInstance, CoInitializeEx, CoTaskMemFree, CLSCTX_ALL, COINIT_MULTITHREADED},
        UI::Shell::{
            DesktopWallpaper, IDesktopWallpaper, DWPOS_CENTER, DWPOS_FIT, DWPOS_SPAN, DWPOS_STRETCH, DWPOS_TILE,
        },
    },
};

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Wallpaper {
    #[serde(skip)]
    pub picture: Option<PathBuf>,
    /// The area the picture covers, in physical pixels: one screen, or all of them for "Span".
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
    /// "fill", "fit", "stretch", "center" or "tile", as set in Windows.
    pub fit: &'static str,
    /// Red, green and blue around or instead of the picture.
    pub color: [u8; 3],
    /// Changes whenever any of this or the picture itself does.
    pub stamp: String,
}

fn take(text: PWSTR) -> String {
    // SAFETY: Windows hands over a valid string that has to be freed here.
    unsafe {
        let copy = text.to_string().unwrap_or_default();
        CoTaskMemFree(Some(text.0 as *const _));
        copy
    }
}

/// The wallpaper at a point of the desktop. Call it from a background thread.
pub fn at(point: (i32, i32)) -> Result<Wallpaper> {
    // SAFETY: plain COM calls on this thread; every string they return is freed by `take`.
    unsafe {
        // Fine to repeat on the same thread.
        let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
        let desktop: IDesktopWallpaper = CoCreateInstance(&DesktopWallpaper, None, CLSCTX_ALL)?;

        let mut screens = Vec::new();
        for index in 0..desktop.GetMonitorDevicePathCount()? {
            let id = desktop.GetMonitorDevicePathAt(index)?;
            // A screen that is known but unplugged has no area.
            if let Ok(area) = desktop.GetMonitorRECT(PCWSTR(id.0)) {
                let (width, height) = (area.right - area.left, area.bottom - area.top);
                if width > 0 && height > 0 {
                    let picture = desktop.GetWallpaper(PCWSTR(id.0)).map(take).unwrap_or_default();
                    screens.push((Area { x: area.left, y: area.top, width, height }, picture));
                }
            }
            CoTaskMemFree(Some(id.0 as *const _));
        }

        let position = desktop.GetPosition()?;
        let color = desktop.GetBackgroundColor()?.0;
        let (mut area, mut picture) = screens
            .iter()
            .find(|(area, _)| area.contains(point))
            .or(screens.first())
            .cloned()
            .unwrap_or((Area { x: 0, y: 0, width: 1920, height: 1080 }, String::new()));
        if picture.is_empty() {
            picture = desktop.GetWallpaper(PCWSTR::null()).map(take).unwrap_or_default();
        }
        if position == DWPOS_SPAN {
            let left = screens.iter().map(|(area, _)| area.x).min().unwrap_or(area.x);
            let top = screens.iter().map(|(area, _)| area.y).min().unwrap_or(area.y);
            let right = screens.iter().map(|(area, _)| area.x + area.width).max().unwrap_or(area.x + area.width);
            let bottom = screens.iter().map(|(area, _)| area.y + area.height).max().unwrap_or(area.y + area.height);
            area = Area { x: left, y: top, width: right - left, height: bottom - top };
        }

        // Lets tests use a neutral picture instead of the real wallpaper.
        #[cfg(debug_assertions)]
        if let Ok(path) = std::env::var("DIALS_TEST_WALLPAPER") {
            picture = path;
        }

        let picture = Some(PathBuf::from(picture)).filter(|path| path.is_file());
        let changed = picture
            .as_ref()
            .and_then(|path| fs::metadata(path).ok()?.modified().ok()?.duration_since(UNIX_EPOCH).ok())
            .map_or(0, |time| time.as_millis());
        let fit = match position {
            DWPOS_CENTER => "center",
            DWPOS_TILE => "tile",
            DWPOS_STRETCH => "stretch",
            DWPOS_FIT => "fit",
            _ => "fill",
        };
        Ok(Wallpaper {
            stamp: format!("{picture:?} {changed} {fit} {color} {area:?}"),
            picture,
            x: area.x,
            y: area.y,
            width: area.width,
            height: area.height,
            fit,
            color: [color as u8, (color >> 8) as u8, (color >> 16) as u8],
        })
    }
}
