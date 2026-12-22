# Sotto Brand Guide

## Identity
- **Name:** Sotto *(from Italian "sotto voce": spoken quietly, as an aside)*
- **Tagline:** Your quiet aside for live calls.
- **Voice:** Calm, concise, capable, understated. No hype, no jargon, no decorative clutter.
- **Category:** Desktop call companion / floating glass utility

## Logo Mark
Two overlapping translucent rounded-square panes offset diagonally.
The back pane represents the screen you share; the front pane represents the private layer only you see. The sapphire lens at the intersection marks the quiet overlap.

### Assets in `/brand`
- `sotto-icon.svg` / `sotto-icon-light.png`: Primary light app icon
- `sotto-icon-dark.svg` / `sotto-icon-dark.png`: Dark mode app icon
- `sotto-mark-transparent.png`: Floating mark without outer squircle tile
- `sotto-wordmark.svg`: Horizontal lockup on light surface
- `sotto-wordmark-dark.svg`: Horizontal lockup on dark surface

## Color Palette
| Token | Hex | Role |
| :--- | :--- | :--- |
| Obsidian Ink | `#111318` | Primary typography, dark surface base |
| Glacier Base | `#F4F6F9` | Light surface base, wordmark canvas |
| Steel Muted | `#5B6578` | Secondary labels, captions, subtle icons |
| Signal Sapphire | `#2F6DF6` | Primary action, active focus, lens intersection |
| Shield Emerald | `#22A06B` | Capture protection active indicator |
| Caution Amber | `#C97A10` | Capture protection paused / fallback alert |

## Typography
Zero-dependency system UI stacks for instant offline startup:
- **UI Sans:** `-apple-system, BlinkMacSystemFont, "Segoe UI Variable Text", "Segoe UI", "Inter", system-ui, sans-serif`
- **Monospace:** `"Cascadia Code", "JetBrains Mono", "SF Mono", Consolas, monospace`

## Design Principles
1. **Glass with restraint:** Multi-stop specular rim highlights and calibrated blur, tuned so text stays legible over bright slides or dark terminals.
2. **Respect attention:** Small when idle, generous when open, instant dismissal via keyboard.
3. **Honest status:** Indicators report actual OS display affinity states (`WDA_EXCLUDEFROMCAPTURE`, `WDA_MONITOR`, `WDA_NONE`), never fake badges.
