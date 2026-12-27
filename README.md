<div align="center">

<img src="src/assets/logo.svg" alt="Dials logo: two open rings turning against each other" width="96" />

# Dials

**A glass widget on your desktop with a short focus game for every day.**

Numbers are scattered over rings that turn against each other, and you have 90 seconds to find them in order. A small widget on the Windows desktop shows today's challenge, and a little dial peeks over the taskbar when it is time to play. A click opens the game in the middle of the screen. Your goal, streak and weekly report wait in the app.

[![Download for Windows](https://img.shields.io/badge/Download_for_Windows-Dials_0.2.0-0A6CFF?style=for-the-badge&logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTMgNWw4LTEuMXY3LjZIM3ptOS0xLjJMMjEgMi41djloLTl6TTMgMTIuNWg4djcuNkwzIDE5em05IDBoOXY5bC05LTEuM3oiLz48L3N2Zz4=)](https://github.com/MuddasarGhafoor/Dials/releases/latest)

![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-2021-000000?logo=rust&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-Base_UI-000000?logo=shadcnui&logoColor=white)
![Works offline](https://img.shields.io/badge/works-offline-0d9488)
[![License: MIT](https://img.shields.io/badge/License-MIT-0A6CFF)](LICENSE)

</div>

<p align="center">
  <img src="docs/screenshots/desktop.png" alt="The challenge widget in the corner of the desktop, the game window in the middle, and the little dial looking over the taskbar" width="100%" />
</p>

| The game | The result |
| :---: | :---: |
| ![A round of 1 to 25 with 10 to find next](docs/screenshots/playing.png) | ![A new best time, with buttons to play again, try 1 to 50 or open the app](docs/screenshots/result.png) |
| **Weekly report** | **Today (dark mode)** |
| ![Rounds a day next to the week before, best rounds and the best time of day](docs/screenshots/report.png) | ![The Today page in dark mode with the daily goal, streak, best time and pace](docs/screenshots/today-dark.png) |

## Table of contents

- [About](#about)
- [What's inside](#whats-inside)
- [More screenshots](#more-screenshots)
- [Install](#install)
- [Getting started](#getting-started)
- [How it's built](#how-its-built)
- [Testing](#testing)
- [License](#license)

## About

Dials started with a short video of numbers on turning circles that you count in order as fast as you can. Most games like that wait inside an app until you remember them. Dials puts today's challenge on the desktop, reminds you as often as you like, and gets out of the way after one round.

It is a small game and a record of how you do at it. It makes no claims about health or intelligence.

Everything stays on your computer: no account, no server, no tracking.

## What's inside

### The game

- Numbers from 1 to 25, 50, 75 or 100, scattered at random over three to five rings. The outermost ring turns left, the next one right, and so on inwards.
- Click them in order within 90 seconds. The number to find is in the middle, and the time left runs around the edge.
- A wrong click is counted, not punished. When time runs out, Dials shows where the next number was.
- It plays in a window of its own, in the middle of the screen, with one fixed size for each level. The result shows in the same window, with the next level one click away.

### The widget

| Feature | Details |
| --- | --- |
| **Today's challenge** | The rounds done today, the game and its numbers. A click starts a round. |
| **Part of the desktop** | Behind every window, never in the taskbar, and still there after "Show desktop" (`Win` + `D`) |
| **Yours to place** | Drag it anywhere, and it stays there after a restart. Right-click to hide it. |
| **Real glass** | It shows your own wallpaper, blurred, and follows when the wallpaper changes |

### The reminder

| Feature | Details |
| --- | --- |
| **A little dial** | It looks over the edge of the taskbar on the left, on the right, then comes up in the middle and says "Time for Rings". A click starts a round. |
| **When you want it** | Every 15 or 30 minutes, every 1, 2 or 3 hours, at set times, or never. The time counts from when you open the computer, and again after each round. |
| **Gone by itself** | It crosses once, in about 14 seconds, and comes back after the next interval |
| **Out of the way** | It never takes the keyboard, and it waits while you play or use something in full screen |

### The app

The app stays closed until you open it from the Start menu, from the taskbar if you pinned it, or with the small chart button in a result.

| Page | What it shows |
| --- | --- |
| **Today** | Play, the daily goal, the streak, the best time and your pace over the last 30 rounds |
| **Rounds** | Every round of a level, with time, pace and wrong clicks |
| **Weekly report** | A week next to the one before: rounds a day, best rounds, pace and the best time of day. Saves as a PDF in Downloads. |
| **Reminders** | How often to be reminded, set times, and the game or a day off for each weekday |
| **Settings** | Daily goal, light or dark, the widget, starting with Windows, and deleting your rounds |

Text stays readable on any wallpaper: dark spots behind light glass are lifted and bright spots behind dark glass are dimmed.

## More screenshots

| Widget (light) | Widget (dark) |
| :---: | :---: |
| <img src="docs/screenshots/widget-light.png" alt="The widget in light mode" width="195" /> | <img src="docs/screenshots/widget-dark.png" alt="The widget in dark mode" width="195" /> |
| **Reminders** | **Rounds** |
| ![A reminder every hour, two set times, and a game or a day off for each weekday](docs/screenshots/reminders.png) | ![The table of all rounds of 1 to 25](docs/screenshots/rounds.png) |

The screenshots use a sample desktop and sample rounds.

## Install

1. Download `Dials_0.2.0_x64-setup.exe` from the [latest release](https://github.com/MuddasarGhafoor/Dials/releases/latest) and open it. It needs no administrator rights.
2. The installer is not signed, so Windows may show "Windows protected your PC". Choose **More info**, then **Run anyway**.
3. Open Dials. The widget is in the upper right corner of your desktop.

Dials starts with Windows until you turn that off in Settings. If you hid the widget, open Dials from the Start menu and turn it back on there.

Your rounds and settings are in `%APPDATA%\com.dials.desktop`.

## Getting started

### Prerequisites

- Windows 10 or 11 with [WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) (part of Windows 11)
- [Node.js](https://nodejs.org/) 24 or later and [pnpm](https://pnpm.io/)
- [Rust](https://rustup.rs/) and the Microsoft C++ Build Tools, see the [Tauri prerequisites](https://tauri.app/start/prerequisites/)

### 1. Clone and install

```bash
git clone https://github.com/MuddasarGhafoor/Dials.git
cd Dials
pnpm install
```

### 2. Run the app

```bash
pnpm app
```

The first start takes a few minutes, because all of the Rust code is compiled once.

### Scripts

| Command | Description |
| --- | --- |
| `pnpm app` | Run Dials in development |
| `pnpm installer` | Build the installer into `src-tauri/target/release/bundle/nsis` |
| `pnpm build` | Check types and build only the pages |
| `pnpm test` | Run the tests of the pages |
| `pnpm tauri icon src/assets/logo.svg` | Make the app icons from the logo |

## How it's built

```mermaid
flowchart LR
    windows[Windows desktop<br/>and taskbar] --> rust[Rust<br/>windows, storage, PDF]
    rust --> widget[Widget<br/>today's challenge, timer]
    widget -- time is up --> remind[Reminder<br/>on the taskbar]
    widget -- click --> play[Game window<br/>round and result]
    remind -- click --> play
    play -- chart button --> app[App<br/>report, reminders, settings]
    play -- rounds --> rust
```

1. **On the desktop** (`src-tauri/src/placement.rs`): the widget's window is owned by the desktop, so "Show desktop" does not hide it. Whenever Windows wants to raise it, it answers "at the very back".
2. **The reminder** (`src/widget/reminder.ts`, `src/remind/main.ts`, `src-tauri/src/reminder.rs`): the widget's page keeps the time. The dial gets a small window on the edge of the taskbar, cut to its shape so clicks beside it go to what is below, and the window is closed again after 14 seconds.
3. **The glass** (`src-tauri/src/wallpaper.rs`, `src/components/backdrop.tsx`): Rust finds the wallpaper and the page draws it small, blurs it and lays it exactly behind the window.
4. **The rings** (`src/lib/game.ts`, `src/lib/dial.ts`): the rules and geometry know nothing about the screen, and a canvas draws them.
5. **The plan** (`src/lib/plan.ts`, `src/lib/week.ts`): goal, streak, reminders and the weekly report are worked out from the saved rounds each time.

### Tech stack

| Layer | Technology |
| --- | --- |
| Desktop | [Tauri 2](https://tauri.app) (Rust) with the `windows` and `webview2-com` crates |
| Pages | [React 19](https://react.dev), TypeScript (strict), [Vite](https://vite.dev) |
| UI | [Tailwind CSS v4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) on Base UI, [lucide](https://lucide.dev) icons, [Inter](https://rsms.me/inter/) |
| Game and charts | Canvas for the rings, plain SVG for the charts |
| Storage | JSON files in the app's own folder |
| Tests | Node's test runner and `cargo test` |
| Installer | NSIS |

### Project structure

```text
src/
├── widget/                # The widget on the desktop, and the timer of the reminder
├── remind/                # The little dial on the taskbar (drawn in remind.html)
├── play/                  # The game window: the rings and their result
├── app/                   # The app window: Today, Rounds, Weekly report, Reminders, Settings
├── components/            # Glass backdrop, resting dial, goal ring, pickers
│   └── ui/                # shadcn/ui components
├── lib/                   # Rules, drawing, plan and streak, weekly report, storage, theme
├── assets/logo.svg        # The logo, source of all icons
└── styles.css             # Colors and glass, light and dark
src-tauri/
├── src/                   # Windows, desktop and taskbar placement, wallpaper, storage, PDF
├── icons/                 # App icons
└── tauri.conf.json        # Windows and installer settings
tests/                     # Tests of the rules, plan, report and contrast
docs/screenshots/          # Images for this README
```

A new game gets a line in `GAMES` in `src/lib/plan.ts`, which makes it show up on the Reminders page, and a component of its own in `src/play/`.

## Testing

```bash
pnpm test
```

```bash
cd src-tauri && cargo test
```

The tests cover the rings (every number appears once and none overlap), picking a number, the streak over days off and clock changes, set times and reminders, the weekly report, text contrast on any wallpaper, and storage that survives a half-written file.

## License

Released under the [MIT License](LICENSE). © 2026 Muddasar Ali Ghafoor.

---

<div align="center">

Built by [MuddasarGhafoor](https://github.com/MuddasarGhafoor)

</div>
