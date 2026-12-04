# Oka UI Refactor — Agent Brief

You are refactoring the UI of **Oka**, a Tauri v2 + React + TypeScript video-meeting desktop app (Windows WebView2 primary, macOS secondary). The owner finds the current UI hard to read and generic. Fix everything below in one pass.

## Ground rules

- **Do not change behavior.** No changes to state, props, routing, handlers, data, or Tauri config. Visual/markup refactors only.
- **No new dependencies.** Plain CSS + existing components. Keep the `ms-` class prefix.
- **Keep existing design-token names** (`--ms-*`). Change their values and add new ones; do not rename or delete tokens other files use.
- **Do not re-add** the next-meeting chip or profile block in the top bar. The owner removed them on purpose.
- **Do not invent product facts** (prices, limits, features). Keep every fact already in the code; rewrite only the wording around them.
- Pages in scope: Home, Meetings, Contacts, Recordings, Calendar, Billing, Diagnostics, plus the sidebar and top bar.
- Already restyled (leave structure alone, only apply the token updates below): `DashboardTopbar.tsx`, `DashboardTopbar.css`, `WindowControls.css`.
- When a choice is ambiguous, make a reasonable decision, apply it consistently, and list it under "Assumptions" in your final summary.

## What's wrong (the diagnosis)

1. **Text is too small, thin, and low-contrast.** Sidebar labels, captions, pills, and subtitles are about 10–11px, light gray on near-white. Windows renders thin weights lighter than macOS.
2. **Flat hierarchy.** Everything is a bordered, rounded, shadowed card, often a card inside a card. Nothing signals what matters most.
3. **Template tells.** Gradient logo tile and avatar, glowing gradient icon tiles, stacked pill badges, orange + blue + purple with no system, hover lift on cards.
4. **Wasted layout.** Contacts has an inner scroll box with a clipped last row and empty space below, and a 4-column grid that strands one card. Content sits in a narrow column with large margins.
5. **Copy and labeling problems.** Vague Billing marketing copy; the Starter button reads "Upgrade to Starter" while the user is on Pro (it is a downgrade).

## 1. Design tokens (do this first)

Update the global stylesheet where `--ms-*` tokens are defined.

### Typography

```css
:root {
  --ms-font: "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system,
    "SF Pro Text", Roboto, "Helvetica Neue", Arial, sans-serif;

  --ms-text-xs: 12px;   /* captions, badges, table headers. HARD MINIMUM. */
  --ms-text-sm: 13px;   /* secondary text, buttons, meta lines */
  --ms-text-base: 14px; /* body, row titles, inputs */
  --ms-text-md: 16px;   /* emphasized body */
  --ms-text-lg: 18px;   /* section headings */
  --ms-text-xl: 24px;   /* page-level hero numbers/titles */
}

html {
  font-family: var(--ms-font);
  font-size: 14px;
  line-height: 1.45;
  text-rendering: optimizeLegibility;
}
```

Rules:
- **No text below 12px anywhere.** Find offenders with
  `grep -rnE "font-size:\s*(0\.[0-7][0-9]*rem|(9|10|11)(\.[0-9]+)?px)" src --include=*.css`
  (0.75rem and above are fine; review each match). Also check inline styles and TSX.
- Weights: 400 body, **500 for all text under 14px**, 600 for labels/row titles/buttons, 700 only for hero numbers. Never use weight 300 or lighter.
- Remove negative `letter-spacing` on text under 16px. Use `font-variant-numeric: tabular-nums` on times, countdowns, prices, sizes, and counts.

### Color

Keep one brand accent. Everything else is neutral or semantic.

```css
:root {
  --ms-bg: #f8fafc;            /* page background */
  --ms-surface: #ffffff;       /* panels */
  --ms-surface-alt: #f1f5f9;   /* inputs, subtle fills */
  --ms-surface-hover: #e9eef5;

  --ms-text-main: #0b1220;
  --ms-text-muted: #475569;    /* secondary text (7:1 on white) */
  --ms-text-subtle: #64748b;   /* captions ≥12px/500 only; never below this */

  --ms-border: #e2e8f0;
  --ms-border-strong: #cbd5e1;

  --ms-primary: #2563eb;       /* fills/buttons (white text OK) */
  --ms-primary-text: #1d4ed8;  /* blue text links on white */
  --ms-primary-soft: #eff4ff;  /* selected/active tint */

  --ms-emerald: #10b981;       /* online / connected / pass */
  --ms-danger: #dc2626;        /* badge, destructive, fail */
  --ms-warning: #d97706;       /* pending / caution */
}
```

Rules:
- **Remove the orange.** Orange "Start Call" becomes the primary (solid blue) button; "Join Call" becomes secondary (white fill, 1px `--ms-border-strong`, `--ms-text-main` text, hover `--ms-surface-hover`). Hosting is the more important action.
- **No gradients anywhere** (logo tile, avatars, icon tiles, buttons). Use flat fills.
- Blue small text must use `--ms-primary-text`, not `--ms-primary`.
- Semantic colors only for status (online, connected, error, pending). Never decorative.

### Shape, depth, spacing

```css
:root {
  --ms-radius-sm: 6px;  /* buttons, inputs, chips */
  --ms-radius-md: 8px;  /* panels */
  /* remove any 12px/16px/20px radii on cards and tiles */
  --ms-shadow-pop: 0 8px 24px rgba(15, 23, 42, 0.12); /* menus/modals ONLY */
}
```

- **Panels use a 1px border and no shadow.** Shadows only on popovers/modals. Delete card hover-lift (`transform: translateY`, hover shadows). Hover changes background or border color only.
- **No card inside a card.** A panel contains sections separated by headings and a 1px divider or 16–24px spacing, not nested bordered boxes.
- Spacing scale: 4 / 8 / 12 / 16 / 24 / 32. Page padding 24px (32px above 1400px). Panel padding 20px.
- Content container: `max-width: 1200px; width: 100%; margin: 0 auto`, so it uses the window instead of floating in a narrow column.

### Controls

- Button heights: 32px (small), 36px (default), 40px (hero). Min hit target 32px. Text 13px/600.
- Inputs: 36px high, 14px text, 1px `--ms-border-strong`, radius 6px, visible `:focus-visible` ring (`2px solid var(--ms-primary)`, offset 1px).
- Every interactive element has a visible `:focus-visible` state.
- **Scrollbars:** replace the heavy gray arrow scrollbar globally:
  ```css
  * { scrollbar-width: thin; scrollbar-color: #cbd5e1 transparent; }
  ```
- Respect `prefers-reduced-motion` (disable transitions/animations).

## 2. Sidebar

- Labels: 12px / 500, `--ms-text-muted`; active label `--ms-primary-text` / 600.
- Icons: 22px (currently ~18px), stroke 1.75.
- Item: min-height 56px, radius 8px. Active state = `--ms-primary-soft` fill + the existing 3px left bar. Hover = `--ms-surface-hover`.
- Logo tile: 36px, **flat** `--ms-primary`, radius 8px. Remove the gradient and any glow.
- Bottom user avatar: flat tinted circle (`--ms-primary-soft` background, `--ms-primary-text` initials 12px/600), with a presence dot (10px, 2px white ring).
- Meetings badge ("3"): 18px circle, `--ms-danger`, 12px/600 white, positioned top-right of the icon without overlapping the glyph.
- Add `data-tauri-drag-region` to the empty top strip above the logo and to the empty sidebar space between nav and avatar, so the window can be dragged from there. Interactive items stay non-draggable.

## 3. Top bar and window controls

- Window control glyphs: 11px, stroke 1.2, color `--ms-text-main` at 80% opacity (currently too faint). Hover/active/close-red behavior stays.
- Bell glyph 18px; unread dot 8px, 2px surface-colored ring, offset so it sits on the top-right of the bell without covering it.
- Apply the font/color tokens above. Leave grid, search centering, drag-region setup, and inactive-window dimming as they are.

## 4. Pages

### Home

- Make the **next session the hero.** The first item of "Today's Agenda" is shown as a larger row: time at `--ms-text-xl`/700 tabular, title 18px/600, host and participants on the meta line, and a 40px primary button ("Start Call" if host, otherwise "Join Call"). Remaining sessions are normal rows below it.
- Replace the four big tiles (New Meeting, Join Call, Schedule, Hardware Check) with a **single row of four compact action buttons** above the agenda: 36px flat tinted-square icon (`--ms-primary-soft`, no gradient, no glow), label 14px/600, description 13px muted. They stay equal-width but visually quieter than the hero.
- Agenda rows: delete the category pills ("Sprint Planning", "Design System", "1:1 Alignment"). Move the category into the meta line as plain muted text. Row title 14px/600, meta 13px/500 muted, times tabular. Copy-link button becomes an icon-only 32px ghost button with tooltip.
- Heading "Today's Agenda" 18px/600; subtitle "3 upcoming sessions" 13px muted.

### Meetings

- Remove the nested "Schedule Ahead" card: it becomes a section in the same panel, with a heading and a divider.
- Camera/Mic: real toggle controls (switch + label), 36px, clear on/off visual difference that does not rely on color alone (icon changes to the slashed variant when off).
- "Upcoming Schedule" reuses the same agenda row component as Home and Calendar. **Build one shared `AgendaRow` and use it in all three places** if they are currently duplicated.
- Form labels 13px/600, helper text 12px/500 muted.

### Contacts

- Replace the card grid with a **list/table**: rows 56px high, columns = avatar (32px, flat tinted initials) + name (14px/600) with role beneath (13px muted) · presence (dot + "Online"/"Offline" 13px) · actions (small primary "Call", ghost "Message"). Divider between rows. Header row 12px/600 muted, sentence case.
- Remove the inner scroll container. The **page scrolls**, not a box inside a card. No clipped last row.
- Filter control (All / Online / Offline): segmented control, 32px, 13px/500, selected = white fill + 1px border on `--ms-surface-alt` track. "Invite Member" stays the single primary button.
- "Showing 5 of 5 contacts" at 13px/500 muted.
- Avatars: single flat style (tinted background, matching text color). Do not use a different bright color per person.

### Recordings

- Table: header 12px/600 muted sentence case (not tiny ALL CAPS), rows 48px, hover fill, tabular numbers for size and time. File-type icons are small (20px) and monochrome-tinted, not colored tiles.
- Storage bar: 8px high, radius 4px; legend 13px with color swatches; "7.2 GB available" in 14px/600 aligned right.
- "Download": ghost button with icon, 32px.

### Calendar

- Integration rows: 56px, logo 28px, name 14px/600, description 13px muted. Status is **text with a dot** ("Connected" with a green dot), not a pill. "Connect" is a secondary button.
- "Today's Schedule" uses the shared `AgendaRow`.

### Billing

- Keep three plans but differentiate them. The current/recommended plan has a 2px `--ms-primary` border and a solid primary button. The other two have a 1px border and secondary buttons. Delete the floating "Most Popular · Current Plan" badge; show a single plain "Current plan" label inside the card header.
- **Fix button labels:** on the current plan the button is "Manage plan". Lower tiers read "Switch to Starter" (not "Upgrade to Starter"); higher tiers read "Upgrade to Enterprise". Derive from plan order relative to the current plan.
- Copy: replace the vague header line with *"Compare plans. Prices are per seat per month, billed annually."* Give each plan a one-line plain description that restates facts already on the card (for example participant limit and session length for Starter). Keep all feature bullets exactly as they are in code; remove marketing phrasing only where it adds no information.
- Price: number 32px/700 tabular, "/seat/mo" 13px muted. Monthly/Annual toggle becomes a segmented control with "Save 20%" as plain text in the annual option, not a green pill.
- Feature bullets 14px/400, check icons 16px in `--ms-primary-text`.

### Diagnostics

- Replace "Pending Check" pills with a status indicator: icon + 13px/500 text ("Not run", "Passed", "Failed") using muted/emerald/danger; icon shape differs per state.
- "Run Full Diagnostic" is the single primary action; per-device rows are plain rows with dividers, not nested cards.
- Support form: labels 13px/600 above fields, 36px inputs, 100px textarea, full-width "Submit support ticket" primary button (sentence case).
- Standardize button casing: **sentence case** everywhere ("Submit support ticket", "Start meeting now", "Invite member").

## 5. Cross-cutting cleanup

- Search the codebase for duplicated one-off styles (inline `style={{}}`, hard-coded hex colors, hard-coded font sizes) and replace with tokens.
- Remove unused CSS rules created by deleted elements (pills, gradient tiles, card hover lifts).
- Keep all `aria-label`s; add `aria-label`s for any icon-only buttons you create.
- Check keyboard navigation: Tab order is logical, Ctrl/Cmd+K still focuses search, and every control shows a focus ring.

## 6. Acceptance checklist

Verify each item before finishing.

- [ ] No computed font-size below 12px on any page (spot-check in DevTools).
- [ ] No gradients, glows, card hover lifts, or nested bordered cards remain.
- [ ] Only one accent color (blue) plus semantic status colors; no orange.
- [ ] Home shows a hero next-session row plus one compact action row. No pill badges.
- [ ] Contacts is a list with page-level scroll; nothing is clipped.
- [ ] Billing buttons are correct relative to the current plan; no "Upgrade" shown for a lower tier.
- [ ] All times, prices, sizes, and counts use tabular numerals.
- [ ] Layouts hold at **1000px, 1364px, and 1920px** window widths with no horizontal scroll and no clipped content.
- [ ] Contrast: all body and secondary text ≥ 4.5:1 against its background.
- [ ] `tsc --noEmit` and the production build pass; no new console warnings.
- [ ] Window can still be dragged from the top bar and the sidebar's empty areas; resize, minimize, maximize, and close still work.

## 7. Work order

1. Tokens and global styles (section 1).
2. Shared components: `AgendaRow`, buttons, segmented control, status indicator, table/list row.
3. Sidebar, top bar, and window controls (sections 2–3).
4. Pages in this order: Home, Contacts, Meetings, Calendar, Recordings, Billing, Diagnostics.
5. Cross-cutting cleanup and the acceptance checklist.

## Final output

Reply with: a per-file change summary, the list of assumptions you made, and anything from this brief you could not do (and why).
