# SleepNote — Architecture

## Component tree

```
App.vue
├── DiaryToolbar.vue   — month navigation, paint tools, icons, JSON/PDF/PNG, language toggle
├── MonthGrid.vue      — month board (hour header + day rows); handles drag-paint and tooltip
│   └── DayRow.vue     — one day: date label + sleep total (HH:MM) + 48 slot cells
│       └── SlotCell.vue — one 30-minute slot: fill pattern + optional icons + current-time overlay
├── DayFocus.vue       — single-day view: 48 time-labelled slots as a tall list (shown instead of MonthGrid in Day mode)
└── DiaryLegend.vue    — legend of fill patterns and icons
```

## Data model

The whole diary is a single JSON document, serialized to a cookie and to exported files.

```json
{
  "version": 1,
  "customLabels": { "custom1": "Caffeine" },
  "months": {
    "2026-11": {
      "slots": { "5": "..SSSSAAD...SSSS..." },
      "icons": [ { "day": 5, "slot": 8, "type": "medication" } ],
      "notes": { "5": "Caffeine at 15:00" },
      "moods": { "5-8": 7 }
    }
  }
}
```

- `version` — schema version, currently `1`.
- `customLabels` — user-defined names for the three custom fills (`custom1`–`custom3`); a missing key falls back to the localized default name (optional; older documents omit it).
- `months` — keyed by `"YYYY-MM"` (from `TimeUtil.formatMonthKey`).
- `slots` — keyed by the day number as a string; each value is a 48-character row, one character per 30-minute slot.
- `icons` — array of `{ day, slot, type }`; `type` is `medication`, `meal`, or `coffee`.
- `notes` — keyed by the day number as a string; each value is a single-line free-text remark (optional; older documents omit it).
- `moods` — keyed by `"day-slot"` (e.g. `"5-8"`); each value is an integer mood score from 1 to 10 written in that slot, shown on top of the fill (optional; older documents omit it).

Slot characters (`DiaryConstants`):

| Char | State              | Kind          |
| ---- | ------------------ | ------------- |
| `.`  | Empty              | —             |
| `S`  | Sleep              | fixed fill    |
| `A`  | Awake in bed       | fixed fill    |
| `D`  | Daytime sleepiness | fixed fill    |
| `F`  | Forgot to record   | fixed fill    |
| `1`  | Custom 1           | user-defined  |
| `2`  | Custom 2           | user-defined  |
| `3`  | Custom 3           | user-defined  |

## State management

`Composables/DiaryStore.js` exports `useDiaryStore()`, which returns a module-level `reactive` singleton. Every component that calls it shares the same `state` object, so all views stay in sync without props/events or a state library.

`state` holds:

- `viewYear` / `viewMonth` — the visible month (`viewMonth` is 0-based).
- `language` — `en` or `ja`.
- `activeTool` — `{ kind, value }`; `kind` is `state` (Sleep / Awake in bed / Daytime sleepiness / Forgot to record / the three user-defined fills, with Eraser mapped to Empty; it also removes icons and the mood score) or `icon` (medication / meal / coffee).
- `diary` — the document described above.
- `notice` — a transient status message.

Persistence: every mutation calls `saveDiary()`, which immediately writes `JSON.stringify(state.diary)` via `CookieUtil.writeChunkedCookie`. Because one cookie holds only ~4 KB and browsers silently drop larger writes, the value is split across `sleepnote_diary_0`, `sleepnote_diary_1`, … plus a `sleepnote_diary_n` chunk count; the write is read back and `state.saveFailed` raises a warning if it did not stick. `state.storageUsage` (chunks used ÷ a budget of 100) raises a near-limit warning at 80%. When a save exceeds the budget or is refused, `saveDiary()` asks via `window.confirm` to delete the oldest month (never the last one) and rewrites; declining suppresses the dialog until usage fits again. On startup, `loadDiary()` reassembles and parses those cookies (falling back to the legacy single `sleepnote_diary` cookie), falling back to an empty diary on any error. `normalizeDiary()` backfills fields such as `customLabels` on older documents and imported files. The language is persisted immediately to `sleepnote_language`.

## Interaction flow

- **Drag paint** — `MonthGrid` listens for `pointerdown` / `pointermove` / `pointerup` / `pointerleave` on the board. A left-button `pointerdown` on a cell (`[data-slot]`) applies the active tool and, for state tools, records the starting slot (`lastIndex`, a day-major linear index) and sets `painting = true`. While `painting`, `pointermove` applies the tool to every slot between the last painted one and the cell under the pointer, so fast moves and detours off the row leave no gaps, and a drag may continue across day rows. If the pointer returns to the row where the stroke started, everything painted on other rows is restored from `captureSlot` snapshots (`restoreSlot`), so an accidental slip onto another row can be undone by dragging back. Icon tools apply on a single click (no drag).
- **Right-click erase** — a `contextmenu` (right-click) on a slot calls `DiaryStore.clearSlot`, the same action as the eraser tool: it clears the fill, all icons and the mood score of that slot; the native context menu is suppressed on the board.
- **Icon toggle** — with an icon tool active, clicking a slot calls `toggleIconAt`, which adds the icon if absent and removes it if present.
- **Sleep total** — each `DayRow` counts its own `S` (sleep) slots and shows the sum as `HH:MM` in the column after the day label. It is computed from the store on every change, so it updates while painting and on undo/redo. Only the fixed sleep fill counts; awake-in-bed, sleepiness, forgot and custom fills do not.
- **Mood score** — the toolbar's Mood tool has a numeric field; typing a score selects the tool, and clicking a slot writes that score (`DiaryStore.setMoodAt`), shown as a number inside the slot. Like icons it applies on a single click (no drag), and clicking a slot that already has the same score clears it. `MoodUtil.parseMood` normalizes input: digits only, `0` becomes `10`, and a value over 10 keeps the last typed digit. The score to write (`state.moodScore`) is UI-only.
- **Current-time highlight** — `useCurrentTime()` (`Composables/CurrentTime.js`) returns a shared ref that refreshes every 30 seconds. `DayRow` and `DayFocus` map it to a slot with `getSlotIndexAt()`; on today's row or day, the matching `SlotCell` receives `current` and draws a translucent yellow overlay (`.slot-cell__now`). The overlay is its own element, so the fill patterns' `::before` content (the “?” on Forgot) is unaffected.
- **Tooltip and hover crosshair** — on `pointermove`, `MonthGrid` resolves the hovered cell with `document.elementFromPoint` and shows a tooltip such as `11/5 (Wed) 04:00`; the hovered cell's row and column are lightly highlighted (`slot-cell--highlight`) by passing the hovered day/slot down to `DayRow` / `SlotCell`.
- **Undo / Redo** — the store keeps a snapshot history (`past` / `future` stacks); mutations within 500 ms (a drag) coalesce into a single undo step. Toolbar buttons and Ctrl+Z / Ctrl+Shift+Z trigger undo/redo.

## Phone and touch

- **Layout** — below 640px the label, total and notes columns shrink, slots grow to 22px tall, and the board scrolls horizontally. The Day, Sleep and Notes columns stay pinned while the slots scroll.
- **Touch scrolls by default** — `.diary-board` uses `touch-action: pan-x pan-y`. A touch counts as a tap only if the browser did not take over for scrolling. `MonthGrid` applies the tool on `pointerup`, and `pointercancel` discards the pending tap, so a swipe never paints. A tap on a slot that already shows the active fill clears it (`DiaryStore.tapActiveTool`), so tapping twice toggles the fill off.
- **Drag-paint switch** — `state.touchDragPaint` (UI only, not persisted) is shown on coarse pointers only. When on, the board uses `touch-action: none` and touch drags paint like the mouse does. When off, the board scrolls.
- **Input zoom** — the note field is 16px on phones so iOS does not zoom when it is focused.
- **Month / Day mode** — `state.viewMode` (`month` or `day`, UI only) selects `MonthGrid` or `DayFocus`. `state.focusDay` is the day shown in Day mode. Tapping a day label in the month board calls `openDayView(day)`; the Prev/Next buttons call `shiftFocusDay(±1)`, which crosses month boundaries.
- **Shared gestures** — `Composables/PaintGesture.js` (`usePaintGesture`) holds the tap, drag, and right-click handlers used by both `MonthGrid` and `DayFocus`, so painting behaves the same in either view.

## Color theme

All colors live in CSS custom properties in `src/assets/main.css`. The `:root` block holds the light palette and the fill colors. A `@media screen and (prefers-color-scheme: dark)` block overrides them to follow the OS setting. The override is `screen`-only, so printing always uses the light palette. Components reference `var(--color-*)` and `var(--fill-*)` and never hardcode colors.

## PDF / print

PDF is produced by the browser's own print dialog (Save as PDF), not by a library: `DiaryToolbar` calls `window.print()`. `src/assets/main.css` defines an `@media print` block with `@page { size: A4 landscape; margin: 10mm }`. It hides every `.no-print` element (header, toolbar, warning) and cleans up the grid borders/overflow; the month board prints together with a compact legend so everything fits on one A4 page. `print-color-adjust: exact` forces the background fills, and the seven patterns (solid / diagonal hatch / dots / question mark, plus horizontal bars / vertical stripes / checkerboard for the user-defined fills) are chosen to stay distinguishable in black and white. The current-time highlight and its legend entry are hidden in print.

## PNG export

`DiaryToolbar` calls `exportPng()` from `src/Utils/PngExport.js`, which renders the `#capture-area` element (board or day view plus legend, wrapped in `App.vue`) with `html-to-image` at 2x. While rendering, `<html>` gets the `is-capturing` class: `main.css` then disables the dark palette, fixes the month board at 1400px, and removes scrolling, sticky columns, the hover highlight, and the current-time highlight with its legend entry. The class is removed afterwards.

## Class diagram

```mermaid
classDiagram
    class App {
        +state
        +t(key)
    }
    class DiaryToolbar {
        +changeMonth(delta)
        +goToToday()
        +setActiveTool(kind, value)
        +setLanguage(lang)
        +exportJson()
        +importJson(text)
        +print()
    }
    class MonthGrid {
        +days
        +slotIndices
        +painting
        +tooltip
        +onPointerDown(e)
        +onPointerMove(e)
    }
    class DayRow {
        +day
        +isToday
        +currentSlotIndex
    }
    class SlotCell {
        +day
        +slot
        +state
        +icons
        +current
    }
    class DiaryLegend {
        +t(key)
    }
    class DiaryStore {
        +state
        +applyActiveTool(y, m, d, s)
        +setSlotState(y, m, d, s, slotState)
        +getCustomLabel(stateKey)
        +setCustomLabel(stateKey, text)
        +toggleIconAt(y, m, d, s, type)
        +exportJson()
        +importJson(text)
        +undo()
        +redo()
    }
    class CookieUtil {
        +readCookie(name)
        +writeCookie(name, value)
        +readChunkedCookie(name)
        +writeChunkedCookie(name, value)
    }
    class TimeUtil {
        +formatMonthKey(y, m)
        +formatSlotTime(s)
        +getDaysInMonth(y, m)
    }

    App --> DiaryToolbar
    App --> MonthGrid
    App --> DiaryLegend
    MonthGrid --> DayRow
    DayRow --> SlotCell
    MonthGrid --> DiaryStore
    DayRow --> DiaryStore
    DiaryToolbar --> DiaryStore
    DiaryStore --> CookieUtil
    DiaryStore --> TimeUtil
```

## Paint-drag sequence

```mermaid
sequenceDiagram
    participant U as User
    participant M as MonthGrid
    participant S as DiaryStore
    participant C as CookieUtil

    U->>M: pointerdown on [data-slot]
    M->>M: cellAt(x, y) → { day, slot }
    M->>M: painting = true; paintDay = day
    M->>S: applyActiveTool(year, month, day, slot)
    S->>S: setSlotState(...)
    S->>C: saveDiary() (immediate)
    C->>C: writeChunkedCookie('sleepnote_diary', json)

    U->>M: pointermove within the same day row
    M->>S: applyActiveTool(...) only while day == paintDay
    S->>C: saveDiary() (immediate)

    U->>M: pointerup
    M->>M: painting = false; paintDay = null
```
