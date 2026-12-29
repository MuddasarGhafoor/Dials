<div align="center">

<img src="src/assets/logo.svg" alt="Dials logo: two open rings turning against each other" width="96" />

# Dials

**A glass widget on your desktop with 25 short games and puzzles.**

A small widget on the Windows desktop shows the next challenge, a different game after every round. A little dial peeks over the taskbar when it is time to play, and a click opens the game in the middle of the screen. Your goal, streak and weekly report wait in the app.

[![Download for Windows](https://img.shields.io/badge/Download_for_Windows-Dials_0.4.0-0A6CFF?style=for-the-badge&logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTMgNWw4LTEuMXY3LjZIM3ptOS0xLjJMMjEgMi41djloLTl6TTMgMTIuNWg4djcuNkwzIDE5em05IDBoOXY5bC05LTEuM3oiLz48L3N2Zz4=)](https://github.com/MuddasarGhafoor/Dials/releases/latest)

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

| The 25 games | The result |
| :---: | :---: |
| ![All 25 games, each in the middle of a round](docs/screenshots/games.png) | ![A new best in Merge, with buttons to play again, for the next game and for the app](docs/screenshots/result.png) |
| **Weekly report** | **Today (dark mode)** |
| ![Rounds a day next to the week before, best rounds and the best time of day](docs/screenshots/report.png) | ![The Today page in dark mode with the next game, daily goal, streak, best result and all 25 games](docs/screenshots/today-dark.png) |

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

Dials started with a short video of numbers on turning circles that you count in order as fast as you can. Most games like that wait inside an app until you remember them. Dials puts the next challenge on the desktop, reminds you as often as you like, and gets out of the way after one round.

It is a set of small games and a record of how you do at them. It makes no claims about health or intelligence.

Everything stays on your computer: no account, no server, no tracking.

## What's inside

### The games

| Quick games | What to do |
| --- | --- |
| **Merge** | Drop balls into the bowl. Two of the same size become a bigger one. |
| **Blocks** | Drag the shapes onto the board. A full row or column bursts. |
| **Pins** | Shoot all pins into the turning ball without hitting another one |
| **Tower** | Drop each floor right on the one below. What hangs over is cut off. |
| **Leap** | Jump from wheel to wheel before the time on one runs out |
| **Tunnel** | Steer the ball through the openings that come out of the deep |
| **Rings** | Find the numbers in order on rings that turn against each other, 1 to 25, 50, 75 or 100 in 90 seconds |
| **Escape** | Turn the opening to the ball. Every ring it leaves is one more. 45 seconds. |
| **Chain** | One click, one burst. Everything it touches bursts too. |
| **Race** | Pick a marble, and push it past the others at the right moment |
| **Sweep** | Click while the hand is over the mark. It gets faster, and the third miss ends it. |
| **Ink** | Click the color a word is written in, not the color it says. Right answers add time. |
| **Follow** | Keep your eyes on the cup with the gem while they change places |
| **Echo** | Watch the colors light up, then repeat them. One more step each time. |

| By eye | What to do |
| --- | --- |
| **Circle** | Draw a circle around the dot, as round as you can. Three tries. |
| **Slice** | Cut the shape into two halves of the same size |
| **Shade** | Remember a color, then mix it |
| **Exact** | Stop the hidden clock at the right moment |

| Puzzles | What to do |
| --- | --- |
| **Arrows** | Click the arrows in an order that lets all of them out |
| **Pour** | Pour until every glass holds one color |
| **Belt** | Send shooters around the picture. Each one clears the blocks of its color. |
| **Path** | Draw one line from 1 to 8 through every square |
| **Stars** | One star in every row, column and color, and none may touch |
| **Align** | Turn the rings until the picture is whole. Each one takes the next one inside along, the other way. |
| **Sums** | Click numbers that add up to the one in the middle |

- **They take turns.** After every round the next game is up, and you can leave out the ones you don't like.
- **Daily puzzle.** Arrows, Pour, Belt, Path, Stars, Align and Sums have one new board a day, the same for everyone. After it you can play as many others as you want.
- **Play again at once.** The result comes in the same window. One click starts the next round, and another one goes to the next game.
- **Sound.** Every game plays its own notes, and the speaker button in the window turns them off.
- **Keyboard.** The space bar works like a click in games such as Tower, Pins and Leap, and `Enter` starts the next round after a result.
- The rule shows before the first round of a game.

### The widget

| Feature | Details |
| --- | --- |
| **The next challenge** | The rounds done today, the game whose turn it is, and what there is to beat. A click starts a round. |
| **Part of the desktop** | Behind every window, never in the taskbar or in Alt+Tab, and still there after "Show desktop" (`Win` + `D`) |
| **Yours to place** | Drag it anywhere, and it stays there after a restart. |
| **Right-click** | Pick another game, pause the reminders for today, open the app or hide the widget |
| **Real glass** | It shows your own wallpaper, blurred, and follows when the wallpaper changes |

### The reminder

| Feature | Details |
| --- | --- |
| **A little dial** | It looks over the edge of the taskbar on the left, on the right, then comes up in the middle and says "Time for Path". A click starts a round. |
| **Later** | A small button on it that brings it back in 10 minutes |
| **Pause for today** | No reminders until tomorrow |
| **When you want it** | Every 15 or 30 minutes, every 1, 2 or 3 hours, at set times, or never. The time counts from when you open the computer, and again after each round. |
| **Gone by itself** | It crosses once, in about 14 seconds, and comes back after the next interval |
| **Out of the way** | It never takes the keyboard, and it waits while you play or use something in full screen |

### The app

The app stays closed until you open it from the Start menu, from the taskbar if you pinned it, or with the small chart button in a result.

| Page | What it shows |
| --- | --- |
| **Today** | The next game, the daily goal, the streak and all 25 games. A missed day a week is free and does not end the streak. |
| **Rounds** | Every round of a game, with your best, your average and a chart |
| **Weekly report** | A week next to the one before: rounds a day, the best round of each game and your best time of day. Saves as a PDF in Downloads. |
| **Reminders** | How often to be reminded, set times, days off, and which games take turns |
| **Settings** | Daily goal, light or dark, the widget, starting with Windows, and deleting your rounds |

Text stays readable on any wallpaper: dark spots behind light glass are lifted and bright spots behind dark glass are dimmed.

## More screenshots

| Widget (light) | Widget (dark) |
| :---: | :---: |
| <img src="docs/screenshots/widget-light.png" alt="The widget in light mode" width="195" /> | <img src="docs/screenshots/widget-dark.png" alt="The widget in dark mode" width="195" /> |
| **Reminders** | **Rounds** |
| ![A reminder every hour, two set times, Sunday off, and a switch for each of the 25 games](docs/screenshots/reminders.png) | ![All rounds of a game with a chart of how they went](docs/screenshots/rounds.png) |

The screenshots use a sample desktop and sample rounds.

## Install

Dials runs on 64-bit Windows 10 and 11.

1. Download `Dials_0.4.0_x64-setup.exe` from the [latest release](https://github.com/MuddasarGhafoor/Dials/releases/latest) and open it. It needs no administrator rights.
2. The installer is not signed, so Windows may show "Windows protected your PC". Choose **More info**, then **Run anyway**.
3. Open Dials. The widget is in the upper right corner of your desktop.

Dials starts with Windows until you turn that off in Settings. If you hid the widget, open Dials from the Start menu and turn it back on in Settings.

- **Update:** right-click the widget, choose **Quit Dials**, then open the new installer. Your rounds and settings are kept apart from the program.
- **Remove:** open Windows Settings, then **Apps > Installed apps**, and uninstall Dials.
- **Your data:** rounds and settings are in `%APPDATA%\com.dials.desktop`.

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
    rust --> widget[Widget<br/>next game, timer]
    widget -- time is up --> remind[Reminder<br/>on the taskbar]
    widget -- click --> play[Game window<br/>round and result]
    remind -- click --> play
    play -- chart button --> app[App<br/>report, reminders, settings]
    play -- rounds --> rust
```

1. **On the desktop** (`src-tauri/src/placement.rs`): the widget's window is owned by the desktop, so "Show desktop" does not hide it. Whenever Windows wants to raise it, it answers "at the very back". Windows also waits for such a window, so Dials ends itself if it ever gets stuck, before that can hold up the desktop.
2. **The reminder** (`src/widget/reminder.ts`, `src/remind/main.ts`, `src-tauri/src/reminder.rs`): the widget's page keeps the time. The dial gets a small window on the edge of the taskbar, cut to its shape so clicks beside it go to what is below, and the window is closed again after 14 seconds.
3. **The glass** (`src-tauri/src/wallpaper.rs`, `src/components/backdrop.tsx`): Rust finds the wallpaper and the page draws it small, blurs it and lays it exactly behind the window.
4. **The games** (`src/lib/rules/`, `src/play/scenes/`): the rules know nothing about the screen, and each game has a scene that draws them on a canvas and plays their notes. `src/play/round.tsx` does the rest for all of them: the explanation, the countdown, saving and the result.
5. **The daily puzzle** (`src/lib/rules/luck.ts`): a board is dealt from random numbers that start with the name of the game and the date, so everyone gets the same one without a server. Every Stars board is checked to have exactly one solution.
6. **The plan** (`src/lib/plan.ts`, `src/lib/week.ts`): turns, goal, streak, reminders and the weekly report are worked out from the saved rounds each time.

### Tech stack

| Layer | Technology |
| --- | --- |
| Desktop | [Tauri 2](https://tauri.app) (Rust) with the `windows` and `webview2-com` crates |
| Pages | [React 19](https://react.dev), TypeScript (strict), [Vite](https://vite.dev) |
| UI | [Tailwind CSS v4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) on Base UI, [lucide](https://lucide.dev) icons, [Inter](https://rsms.me/inter/) |
| Games and charts | Canvas for the games, plain SVG for the charts, Web Audio for the notes |
| Storage | JSON files in the app's own folder |
| Tests | Node's test runner and `cargo test` |
| Installer | NSIS |

### Project structure

```text
src/
├── widget/                # The widget on the desktop, and the timer of the reminder
├── remind/                # The little dial on the taskbar (drawn in remind.html)
├── play/                  # The game window: countdown, result, drawing and sound
│   └── scenes/            # What each game looks like
├── app/                   # The app window: Today, Rounds, Weekly report, Reminders, Settings
├── components/            # Glass backdrop, resting dial, goal ring, pickers
│   └── ui/                # shadcn/ui components
├── lib/                   # The list of games, plan and streak, weekly report, storage, theme
│   └── rules/             # The rules of each game
├── assets/logo.svg        # The logo, source of all icons
└── styles.css             # Colors and glass, light and dark
src-tauri/
├── src/                   # Windows, desktop and taskbar placement, wallpaper, storage, PDF
├── icons/                 # App icons
└── tauri.conf.json        # Windows and installer settings
tests/                     # Tests of the rules, plan, report and contrast
docs/screenshots/          # Images for this README
```

A new game needs its rules in `src/lib/rules/`, a line in `src/lib/games.ts`, a scene in `src/play/scenes/` that is listed in `src/play/scenes.ts`, and an icon in `src/components/game-icon.tsx`. Everything else picks it up from there.

## Testing

```bash
pnpm test
```

```bash
cd src-tauri && cargo test
```

The tests cover the rules of the games (such as one solution for every Stars board, a way out for every Arrows board, and the same daily puzzle for the same day), the turns, the streak over free days, days off and clock changes, set times and reminders, the weekly report, text contrast on any wallpaper, and storage that survives a half-written file.

## License

Released under the [MIT License](LICENSE). © 2026 Muddasar Ali Ghafoor.

---

<div align="center">

Built by [MuddasarGhafoor](https://github.com/MuddasarGhafoor)

</div>
