//! Finished rounds (one JSON object per line), the settings and the widget's place.
//! Everything stays in the app's own data folder on this computer.

use serde::{de::DeserializeOwned, Deserialize, Serialize};
use serde_json::Value;
use std::{
    fs,
    io::{self, Write},
    path::Path,
};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Round {
    /// Which game it was, such as "rings".
    pub game: String,
    /// When the round ended, in milliseconds since 1970.
    pub at: u64,
    /// The largest number on the rings, 1 in the other games.
    pub level: u32,
    /// How many numbers, dots, steps, hits, words or sums.
    pub found: u32,
    /// How long the round took.
    pub ms: u32,
    pub mistakes: u32,
    pub cleared: bool,
    /// The daily goal at that time, so changing it later leaves past days as they were.
    pub goal: u32,
    /// The day whose puzzle this was, such as "2026-12-29".
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub daily: Option<String>,
}

/// The middle of the widget in physical pixels, whether it was put away,
/// and whether starting with Windows was turned off in Dials.
#[derive(Debug, Clone, Copy, Default, PartialEq, Serialize, Deserialize)]
pub struct Place {
    pub middle: Option<(i32, i32)>,
    pub hidden: bool,
    #[serde(default)]
    pub stay_off: bool,
}

const ROUNDS: &str = "rounds.jsonl";
const SETTINGS: &str = "settings.json";
const PLACE: &str = "widget.json";

fn missing_is_empty(result: io::Result<String>) -> io::Result<String> {
    match result {
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(String::new()),
        other => other,
    }
}

/// A line cut short by a crash or power loss is skipped, the other rounds still load.
pub fn load_rounds(dir: &Path) -> io::Result<Vec<Round>> {
    let text = missing_is_empty(fs::read_to_string(dir.join(ROUNDS)))?;
    Ok(text.lines().filter_map(|line| serde_json::from_str(line).ok()).collect())
}

pub fn add_round(dir: &Path, round: &Round) -> io::Result<()> {
    fs::create_dir_all(dir)?;
    let path = dir.join(ROUNDS);
    // Start on a fresh line even if the last write was cut short.
    let cut_short = missing_is_empty(fs::read_to_string(&path))?.chars().last().is_some_and(|last| last != '\n');
    let line = format!("{}{}\n", if cut_short { "\n" } else { "" }, serde_json::to_string(round)?);
    fs::OpenOptions::new().create(true).append(true).open(path)?.write_all(line.as_bytes())
}

pub fn clear_rounds(dir: &Path) -> io::Result<()> {
    write_whole(dir, ROUNDS, "")
}

/// Written beside the old file first, so a crash never leaves half a file.
fn write_whole(dir: &Path, name: &str, text: &str) -> io::Result<()> {
    fs::create_dir_all(dir)?;
    let fresh = dir.join(format!("{name}.new"));
    fs::write(&fresh, text)?;
    fs::rename(fresh, dir.join(name))
}

fn load<T: DeserializeOwned>(dir: &Path, name: &str) -> Option<T> {
    serde_json::from_str(&fs::read_to_string(dir.join(name)).ok()?).ok()
}

/// The pages decide what is in the settings, this only keeps them.
pub fn load_settings(dir: &Path) -> Option<Value> {
    load(dir, SETTINGS)
}

pub fn save_settings(dir: &Path, settings: &Value) -> io::Result<()> {
    write_whole(dir, SETTINGS, &serde_json::to_string_pretty(settings)?)
}

pub fn load_place(dir: &Path) -> Option<Place> {
    load(dir, PLACE)
}

pub fn save_place(dir: &Path, place: Place) -> io::Result<()> {
    write_whole(dir, PLACE, &serde_json::to_string(&place)?)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn temp_dir(name: &str) -> std::path::PathBuf {
        let dir = std::env::temp_dir().join(format!("dials-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        dir
    }

    fn round(found: u32) -> Round {
        Round {
            game: "rings".into(),
            at: 1_798_000_000_000,
            level: 25,
            found,
            ms: 40_000,
            mistakes: 1,
            cleared: found == 25,
            goal: 3,
            daily: None,
        }
    }

    #[test]
    fn a_place_from_an_older_version_still_loads() {
        let dir = temp_dir("older");
        write_whole(&dir, PLACE, r#"{"middle":[1782,59],"hidden":true}"#).unwrap();
        assert_eq!(load_place(&dir), Some(Place { middle: Some((1782, 59)), hidden: true, stay_off: false }));
    }

    #[test]
    fn nothing_saved_yet() {
        let dir = temp_dir("none");
        assert_eq!(load_rounds(&dir).unwrap(), vec![]);
        assert_eq!(load_settings(&dir), None);
        assert_eq!(load_place(&dir), None);
    }

    #[test]
    fn rounds_come_back_in_order_and_can_be_cleared() {
        let dir = temp_dir("order");
        add_round(&dir, &round(12)).unwrap();
        add_round(&dir, &round(25)).unwrap();
        assert_eq!(load_rounds(&dir).unwrap(), vec![round(12), round(25)]);
        clear_rounds(&dir).unwrap();
        assert_eq!(load_rounds(&dir).unwrap(), vec![]);
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn a_half_written_line_loses_only_itself() {
        let dir = temp_dir("cut");
        add_round(&dir, &round(12)).unwrap();
        let path = dir.join(ROUNDS);
        let text = fs::read_to_string(&path).unwrap() + "{\"game\":\"ri";
        fs::write(&path, text).unwrap();
        add_round(&dir, &round(25)).unwrap();
        assert_eq!(load_rounds(&dir).unwrap(), vec![round(12), round(25)]);
        fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn settings_and_place_are_replaced_whole() {
        let dir = temp_dir("settings");
        save_settings(&dir, &json!({ "goal": 3 })).unwrap();
        save_settings(&dir, &json!({ "goal": 5 })).unwrap();
        assert_eq!(load_settings(&dir), Some(json!({ "goal": 5 })));
        let place = Place { middle: Some((-300, 450)), hidden: true, stay_off: false };
        save_place(&dir, place).unwrap();
        assert_eq!(load_place(&dir), Some(place));
        fs::remove_dir_all(dir).unwrap();
    }
}
