# Design Plan

## Subject
A calendar where every day is a workspace that mixes two different kinds of
commitment: **time** (schedule, tasks, reminders) and **money** (budgets,
expenses). The design's job is to make both legible on the same day cell
without the UI turning into a spreadsheet.

## Color
- `--background` cool graphite/paper (`hsl(220 20% 98%)` light / `hsl(222 26% 8%)` dark) — deliberately *not* warm cream, so it doesn't compete with the two accents below.
- `time` — cobalt `hsl(226 64% 52%)` — schedule blocks, time-based UI, the calendar grid's "now" indicator.
- `money` — gold `hsl(38 92% 50%)` — budget bars, expense chips, spend indicators.
- `success` / `warning` reserved strictly for budget status (under/over), never decorative.

## Type
- Display: **Fraunces** (a warm, slightly editorial serif) — used only for page/section titles and the big numbers on the dashboard (total spend, days remaining). Gives the app a considered, non-SaaS-template feel.
- Body/UI: **Inter** — everything else: labels, buttons, table content.
- Mono: **JetBrains Mono** — timestamps, amounts, and the phase/status eyebrows, so numbers align and read as data.

## Layout
- Month view: a quiet grid; each cell shows a thin cobalt bar (time commitment, proportional to hours scheduled) and a gold ring (budget usage %) rather than a wall of colored chips. Detail lives one click away in the day drawer.
- Day drawer: single scrollable column on mobile, two-pane (schedule+checklist | notes+budget) on desktop, opened as a right-side sheet so the calendar stays visible — the spatial anchor is never lost.

## Signature element
The **commitment ring**: a small dual-tone ring rendered in every day cell and at the top of the day drawer — cobalt arc for scheduled time, gold arc for budget used. It's the one glyph unique to this app, and it's the same shape at every scale (cell → drawer header → dashboard widget), so it functions as a wayfinding motif.

## Motion
Minimal and purposeful: the day drawer slides in (no bounce), checklist items get a 120ms strike-through fade on completion, and the commitment ring animates its arc length on data change. No ambient/decorative motion.
