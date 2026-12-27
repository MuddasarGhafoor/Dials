#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod pdf;
mod placement;
mod storage;
mod wallpaper;

use serde_json::Value;
use std::{
    fs,
    os::windows::process::CommandExt,
    path::PathBuf,
    process::Command,
    sync::Mutex,
    thread,
    time::Duration,
};
use storage::{Place, Round};
use tauri::{
    ipc::Response, AppHandle, Emitter, Manager, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent,
};
use tauri_plugin_autostart::ManagerExt;
use wallpaper::Wallpaper;

/// Windows passes this when it starts Dials by itself.
const AUTOSTART: &str = "--autostart";

struct Dials {
    data: PathBuf,
    place: Mutex<Place>,
    /// Whether today has a game. Unknown until the widget page has read the schedule.
    today: Mutex<Option<bool>>,
    report: Mutex<Option<PathBuf>>,
}

type Answer<T> = Result<T, String>;

fn text(error: impl std::fmt::Display) -> String {
    error.to_string()
}

// ---------- rounds and settings ----------

#[tauri::command]
fn load_rounds(dials: State<Dials>) -> Answer<Vec<Round>> {
    storage::load_rounds(&dials.data).map_err(text)
}

#[tauri::command]
fn save_round(app: AppHandle, dials: State<Dials>, round: Round) -> Answer<()> {
    storage::add_round(&dials.data, &round).map_err(text)?;
    app.emit("rounds-changed", ()).map_err(text)
}

#[tauri::command]
fn clear_rounds(app: AppHandle, dials: State<Dials>) -> Answer<()> {
    storage::clear_rounds(&dials.data).map_err(text)?;
    app.emit("rounds-changed", ()).map_err(text)
}

#[tauri::command]
fn load_settings(dials: State<Dials>) -> Option<Value> {
    storage::load_settings(&dials.data)
}

#[tauri::command]
fn save_settings(app: AppHandle, dials: State<Dials>, settings: Value) -> Answer<()> {
    storage::save_settings(&dials.data, &settings).map_err(text)?;
    app.emit("settings-changed", ()).map_err(text)
}

// ---------- the widget ----------

/// On the desktop when today has a game and the widget was not put away.
fn refresh_widget(app: &AppHandle) -> Answer<()> {
    let dials = app.state::<Dials>();
    let window = app.get_webview_window("widget").ok_or("the widget is missing")?;
    let place = *dials.place.lock().map_err(text)?;
    let today = dials.today.lock().map_err(text)?.unwrap_or(false);
    if today && !place.hidden {
        window.show().map_err(text)?;
        placement::place_widget(&window, place.middle).map_err(text)
    } else {
        window.hide().map_err(text)
    }
}

/// The widget page calls this whenever the day or the schedule changes.
#[tauri::command]
fn set_today(app: AppHandle, dials: State<Dials>, playing: bool) -> Answer<()> {
    let starting = dials.today.lock().map_err(text)?.replace(playing).is_none();
    refresh_widget(&app)?;
    // Opened by hand, Dials shows the app too: the widget may be behind other windows.
    if starting && !std::env::args().any(|argument| argument == AUTOSTART) {
        show_app(&app);
    }
    Ok(())
}

#[tauri::command]
fn widget_hidden(dials: State<Dials>) -> Answer<bool> {
    Ok(dials.place.lock().map_err(text)?.hidden)
}

#[tauri::command]
fn set_widget_hidden(app: AppHandle, dials: State<Dials>, hidden: bool) -> Answer<()> {
    let place = {
        let mut place = dials.place.lock().map_err(text)?;
        place.hidden = hidden;
        *place
    };
    storage::save_place(&dials.data, place).map_err(text)?;
    refresh_widget(&app)?;
    app.emit("widget-changed", ()).map_err(text)
}

/// Called once a drag has settled.
#[tauri::command]
fn remember_place(window: WebviewWindow, dials: State<Dials>) -> Answer<()> {
    let mut place = dials.place.lock().map_err(text)?;
    if window.label() == "widget" && !place.hidden {
        place.middle = Some(placement::middle(&window).map_err(text)?);
        storage::save_place(&dials.data, *place).map_err(text)?;
    }
    Ok(())
}

#[tauri::command]
fn in_sight(window: WebviewWindow) -> Answer<bool> {
    placement::in_sight(&window).map_err(text)
}

// ---------- the app window ----------

/// Async on purpose: creating a window inside a sync command can freeze on Windows.
#[tauri::command]
async fn open_app(app: AppHandle) -> Answer<()> {
    if let Some(window) = app.get_webview_window("app") {
        window.show().map_err(text)?;
        return window.set_focus().map_err(text);
    }
    let window = WebviewWindowBuilder::new(&app, "app", WebviewUrl::App("app.html".into()))
        .title("Dials")
        .inner_size(1040.0, 740.0)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .resizable(false)
        .maximizable(false)
        .skip_taskbar(true)
        // The page shows its own window once it has something to show.
        .visible(false)
        .build()
        .map_err(text)?;
    let widget = app.get_webview_window("widget").ok_or("the widget is missing")?;
    placement::size_app(&window, &widget, false).map_err(text)
}

fn show_app(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        if let Err(error) = open_app(app).await {
            eprintln!("could not open the app window: {error}");
        }
    });
}

#[tauri::command]
fn set_large(window: WebviewWindow, large: bool) -> Answer<()> {
    placement::size_app(&window, &window, large).map_err(text)
}

#[tauri::command]
fn quit(app: AppHandle) {
    app.exit(0);
}

// ---------- the glass ----------

#[tauri::command]
async fn wallpaper(window: WebviewWindow) -> Answer<Wallpaper> {
    wallpaper::at(placement::middle(&window).map_err(text)?).map_err(text)
}

/// The picture file as it is, empty when the desktop is a plain color.
#[tauri::command]
async fn wallpaper_picture(window: WebviewWindow) -> Answer<Response> {
    let found = wallpaper::at(placement::middle(&window).map_err(text)?).map_err(text)?;
    let bytes = found.picture.map(fs::read).transpose().map_err(text)?;
    Ok(Response::new(bytes.unwrap_or_default()))
}

/// Notices another wallpaper, for example in a slideshow, and other screens.
fn watch_desktop(app: AppHandle) {
    thread::spawn(move || {
        let mut last = None;
        let mut last_screens = None;
        loop {
            let screens = app.get_webview_window("widget").and_then(|widget| placement::screens(&widget).ok());
            if screens.as_ref().is_some_and(|screens| !screens.is_empty()) {
                if last_screens.is_some() && last_screens != screens {
                    let _ = refresh_widget(&app);
                }
                last_screens = screens;
            }
            if let Ok(found) = wallpaper::at((0, 0)) {
                if last.as_ref().is_some_and(|stamp| *stamp != found.stamp) {
                    let _ = app.emit("wallpaper-changed", ());
                }
                last = Some(found.stamp);
            }
            thread::sleep(Duration::from_secs(5));
        }
    });
}

// ---------- start with Windows ----------

#[tauri::command]
fn starts_with_windows(app: AppHandle) -> Answer<bool> {
    app.autolaunch().is_enabled().map_err(text)
}

#[tauri::command]
fn set_start_with_windows(app: AppHandle, on: bool) -> Answer<()> {
    let launch = app.autolaunch();
    if on { launch.enable() } else { launch.disable() }.map_err(text)
}

// ---------- the weekly report ----------

/// Saves the report page as a PDF in Downloads and returns the file's name.
#[tauri::command]
async fn save_report(window: WebviewWindow, dials: State<'_, Dials>, name: String) -> Answer<String> {
    let name: String = name.chars().filter(|c| c.is_alphanumeric() || " -".contains(*c)).take(80).collect();
    let folder = window.app_handle().path().download_dir().map_err(text)?;
    // Never replaces an older file.
    let path = (1..)
        .map(|count| if count == 1 { format!("{name}.pdf") } else { format!("{name} ({count}).pdf") })
        .map(|file| folder.join(file))
        .find(|path| !path.exists())
        .ok_or("no free file name")?;
    pdf::save(&window, &path)?;
    *dials.report.lock().map_err(text)? = Some(path.clone());
    Ok(path.file_name().unwrap_or_default().to_string_lossy().into_owned())
}

#[tauri::command]
fn show_report(dials: State<Dials>) -> Answer<()> {
    let Some(path) = dials.report.lock().map_err(text)?.clone() else {
        return Ok(());
    };
    Command::new("explorer").raw_arg(format!("/select,\"{}\"", path.display())).spawn().map(drop).map_err(text)
}

fn main() {
    tauri::Builder::default()
        // Opening Dials again brings up the app, never a second widget.
        .plugin(tauri_plugin_single_instance::init(|app, _, _| show_app(app)))
        .plugin(tauri_plugin_autostart::init(Default::default(), Some(vec![AUTOSTART])))
        .invoke_handler(tauri::generate_handler![
            load_rounds,
            save_round,
            clear_rounds,
            load_settings,
            save_settings,
            set_today,
            widget_hidden,
            set_widget_hidden,
            remember_place,
            in_sight,
            open_app,
            set_large,
            quit,
            wallpaper,
            wallpaper_picture,
            starts_with_windows,
            set_start_with_windows,
            save_report,
            show_report
        ])
        .setup(|app| {
            let data = app.path().app_data_dir()?;
            let place = storage::load_place(&data);
            // The very first start. A development copy must not put itself into Windows.
            if place.is_none() {
                storage::save_place(&data, Place::default())?;
                if !cfg!(debug_assertions) {
                    let _ = app.autolaunch().enable();
                }
            }
            app.manage(Dials {
                data,
                place: Mutex::new(place.unwrap_or_default()),
                today: Mutex::new(None),
                report: Mutex::new(None),
            });
            if let Some(widget) = app.get_webview_window("widget") {
                placement::keep_behind(&widget)?;
            }
            watch_desktop(app.handle().clone());
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() == "widget" && matches!(event, WindowEvent::CloseRequested { .. }) {
                window.app_handle().exit(0);
            }
        })
        .run(tauri::generate_context!())
        .expect("Dials could not start");
}
