//! Saves what a window would print as an A4 PDF, without any system dialog.

use std::{path::Path, sync::mpsc, time::Duration};
use tauri::WebviewWindow;
use webview2_com::{
    Microsoft::Web::WebView2::Win32::{ICoreWebView2Environment6, ICoreWebView2_7},
    PrintToPdfCompletedHandler,
};
use windows::core::{Interface, HSTRING};

/// Waits for the file, so call it from a background thread.
pub fn save(window: &WebviewWindow, path: &Path) -> Result<(), String> {
    let (done, wait) = mpsc::channel::<Result<(), String>>();
    let path = HSTRING::from(path);

    window
        .with_webview(move |webview| {
            let answer = done.clone();
            // SAFETY: runs on the window's own thread while the window is open.
            let started = unsafe {
                (|| {
                    let settings =
                        webview.environment().cast::<ICoreWebView2Environment6>()?.CreatePrintSettings()?;
                    settings.SetShouldPrintBackgrounds(true)?;
                    settings.SetShouldPrintHeaderAndFooter(false)?;
                    // A4 in inches.
                    settings.SetPageWidth(8.27)?;
                    settings.SetPageHeight(11.69)?;
                    webview.controller().CoreWebView2()?.cast::<ICoreWebView2_7>()?.PrintToPdf(
                        &path,
                        &settings,
                        &PrintToPdfCompletedHandler::create(Box::new(move |result, written| {
                            let _ = answer.send(match result {
                                Ok(()) if written => Ok(()),
                                Ok(()) => Err("the file could not be written".into()),
                                Err(error) => Err(error.message()),
                            });
                            Ok(())
                        })),
                    )
                })()
            };
            if let Err(error) = started {
                let _ = done.send(Err(error.message()));
            }
        })
        .map_err(|error| error.to_string())?;

    wait.recv_timeout(Duration::from_secs(20)).unwrap_or(Err("it took too long".into()))
}
