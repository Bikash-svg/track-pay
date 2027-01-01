# Track Pay — Stitch Design Handoff (DESIGN-STITCH.md)

> **Status: ingestion record, not an approval.** Written 2026-12-14 from the owner-supplied Stitch handoff in `/home/bkas/Documents/trackPay-design-/`.
> This file does **not** replace `DESIGN.md`, `DESIGN-TOKENS.md`, `DESIGN-BUILD-PLAN.md` or `COPY.md`. Those files were deliberately not edited in this step.
> Every new token, every changed string and the neo-brutalist style change needs the owner's approval before code or the older design documents change.
> Raw handoff files stay in `/home/bkas/Documents/trackPay-design-/`; they were not moved or copied into the repo.

## 0. How to read this file

- **Verbatim** means copied from the handoff, including `px` values and Tailwind class names.
- **Markdown-only** means the screen has no HTML file in the handoff. Layout and values come from `design_spec_track_pay.md`; exact Tailwind values for that screen are not available.
- **HTML-confirmed** means the value was read from one of the two supplied HTML files.
- **Flag** values: `NEW` (no current equivalent), `CHANGED` (current app has a different value/string), `SAME`, `CONFLICT` (two handoff files or handoff and app disagree), `APPROVAL` (needs the owner before implementation).
- The reference phone width in the handoff is **390–392 px**, `min-h-screen`, 4 dp baseline. Android only.

---

## 1. Source and completeness

### 1.1 Files read in full

| # | File | Lines | Role | Read |
|---|---|---|---|---|
| 1 | `assets_track_pay.md` | 42 | Material Symbols → Lucide icon map, fonts, raster/vector assets | Full |
| 2 | `components_track_pay.md` | 44 | 8 reusable components, variants, props, states, usage matrix | Full |
| 3 | `copy_track_pay.md` | 130 | Verbatim strings grouped by screen | Full |
| 4 | `design_spec_track_pay.md` | 134 | Screen-by-screen layout, elements, interactions (backbone) | Full |
| 5 | `readme_track_pay_handoff (1).md` | 30 | Handoff index, export instructions, open questions | Full |
| 6 | `tokens_track_pay.md` | 77 | Colour, type, spacing, radius, elevation, motion, icon sizes | Full |
| 7 | `track_pay_add_edit_payment.html` | 207 | Tailwind config + Add/Edit Payment dialog markup | Full |
| 8 | `track_pay_ui_states_gallery.html` | 185 | Tailwind config + empty/loading/error/disabled/selected/130% states | Full |

Repo files read as the "current app" reference (not edited):

`src/ui/theme.ts`, `src/ui/copy.ts`, `src/ui/Text.tsx`, `src/ui/Button.tsx`, `src/ui/Card.tsx`, `src/ui/Chip.tsx`, `src/ui/Field.tsx`, `src/ui/Toggle.tsx`, `src/ui/PayRow.tsx`, `src/ui/StatusTag.tsx`, `src/ui/Screen.tsx`, `src/ui/TopBar.tsx`, `src/ui/TabBar.tsx`, `src/ui/Dialog.tsx`, `src/ui/Splash.tsx`, `src/ui/SpendCard.tsx`, `src/ui/PaymentFormDialog.tsx`, `src/features/pending/PendingGrid.tsx`, `src/features/pending/PendingCard.tsx`, `src/features/pending/PendingPod.tsx`, `src/features/lending/LendingDetails.tsx`, `src/features/lending/LendingPod.tsx`, `src/features/history/MonthGroup.tsx`, `src/features/settings/ProfileSection.tsx`, `src/features/settings/ThemeSection.tsx`, `src/features/settings/LimitSection.tsx`, `src/features/settings/RemindersSection.tsx`, `src/features/settings/DataSection.tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/analytics.tsx`, `app/(tabs)/history.tsx`, `app/(tabs)/settings.tsx`, `app/(tabs)/_layout.tsx`, `app/onboarding.tsx`, `app/pending/verify.tsx`, `app/pending/card/[id].tsx`, `app/lending.tsx`, `app/_layout.tsx`, `app.json`, plus `DESIGN.md`, `DESIGN-TOKENS.md`, `DESIGN-BUILD-PLAN.md`, `COPY.md`, `BUILD-TODO.md`.

### 1.2 What was supplied

- A complete token sheet (Light, Dark, shared accents, type, spacing, radii, elevation, motion, icon sizes).
- A complete component sheet (8 components).
- A complete copy inventory (11 screens + dialogs).
- A 134-line screen-by-screen spec covering 11 screens plus the shared shell and dialogs.
- **Two** HTML files: Add/Edit Payment and a UI States Gallery. Both embed the same Tailwind config, so the config values are duplicated and confirm each other.
- A handoff readme that says the Stitch canvas holds **22 screens** (10 Light, 10 Dark, Add/Edit Payment Dialog, UI States Gallery).

### 1.3 What is missing (do not invent)

| Missing item | Consequence |
|---|---|
| **20 screen HTML files** (the readme claims 22 canvas screens; only 2 HTML files were supplied) | Only Add/Edit Payment and the UI States Gallery can be rebuilt from exact Tailwind markup. The other 10 screen specs have layout prose and tokens but **no exact per-screen class strings, no dark variants, no per-state HTML**. |
| Dark-mode HTML for any screen | Dark values exist only as tokens. Dark layout parity is planned, not demonstrated. |
| Splash, Onboarding, TopBar, TabBar, Home, Analytics, History, Settings, Verify Pending, Pending Card, Lending HTML | Same as above. Their "exact values" in this file are the prose values, not extracted classes. |
| Keyboard-open state | The states gallery subtitle mentions empty, loading, error, disabled, selected and 130% only. The Add/Edit web HTML has no keyboard behaviour. `design_spec_track_pay.md` requires keyboard-safe dialogs; the exact layout is unspecified. |
| Hover state | Web-only; the app is touch. Recorded, not planned. |
| Reduce-motion design | Not in any handoff file. Only `DESIGN-BUILD-PLAN.md` requires reduce motion, and the current app has no reduce-motion handling. Open question. |
| Share-intake toast / Dev panel design | Only mentioned as open questions in the handoff readme, no mockup. |

**Do not fabricate the missing 20 screens.** Where a value is not in a supplied file, this document says so.

### 1.4 Screen coverage map

| Screen | `design_spec_track_pay.md` | Exact HTML | Status |
|---|---|---|---|
| 1. Splash | Yes, §1 | No | Prose + tokens only |
| 2. Onboarding | Yes, §2 | No | Prose + tokens only |
| 3. TopBar / TabBar | Yes, §3 | No | Prose + tokens only |
| 4. Home | Yes, §4 | No | Prose + tokens only |
| 5. Analytics | Yes, §5 | No | Prose + tokens only |
| 6. History | Yes, §6 | No | Prose + tokens only |
| 7. Settings | Yes, §7 | No | Prose + tokens only |
| 8. Verify Pending Grid | Yes, §8 | No | Prose + tokens only |
| 9. Pending Card | Yes, §9 | No | Prose + tokens only |
| 10. Lending / Due Details | Yes, §10 | No | Prose + tokens only |
| 11. Add/Edit Payment Dialog | Yes, §11 | **Yes** | HTML-confirmed |
| UI States Gallery | Not a product screen | **Yes** | HTML-confirmed |

### 1.5 Handoff readme's own open questions

Copied verbatim in meaning from `readme_track_pay_handoff (1).md`:

1. **Icon library alignment:** canvas HTML uses Material Symbols Outlined; the RN build uses `lucide-react-native`. `assets_track_pay.md` supplies the 1:1 map.
2. **Dark vs Light:** both themes are built. Confirm whether `Auto` follows `Appearance.getColorScheme()` immediately without restart.
3. **Share intake:** currently copies the shared image silently and exits. Decide whether to show a 1.2 s neo-brutalist toast/chip ("Added to pending") before returning to the UPI app.
4. **Dev panel:** hidden in production. Confirm whether a compact debug drawer is needed on Home in `__DEV__`.
5. **PNG exports:** Stitch exports HTML/CSS/ZIP/Figma, not per-state PNGs; use `Export → ZIP` for all screen files.

---

## 2. Design system (verbatim from `tokens_track_pay.md` + HTML config)

### 2.1 Colour — Light mode ("Muted Alabaster", handoff says default)

| Stitch token | Tailwind name | Hex | RGB | Documented usage |
|---|---|---|---|---|
| `canvas` | `surface` | `#ECE8DE` | `rgb(236, 232, 222)` | App background canvas |
| `card` | `surface-container-lowest` | `#F7F5EF` | `rgb(247, 245, 239)` | Elevated cards, dialogs, bottom bar |
| `surface-low` | `surface-container-low` | `#E5E0D5` | `rgb(229, 224, 213)` | Input wells, secondary chips, progress tracks |
| `surface-mid` | `surface-container` | `#DCD6C9` | `rgb(220, 214, 201)` | Dialog backdrop scrim base |
| `surface-high` | `surface-container-high` | `#D1CBBF` | `rgb(209, 203, 191)` | Disabled button/toggle tracks |
| `text` | `on-surface` | `#111111` | `rgb(17, 17, 17)` | Primary headings, labels, amounts |
| `text-muted` | `on-surface-variant` | `#555044` | `rgb(85, 80, 68)` | Subtitles, hints, timestamps |
| `border` | `ink` / `outline` | `#111111` | `rgb(17, 17, 17)` | 2 px neo-brutalist borders and hard offset shadows |
| `divider` | `outline-variant` | `#C7C0B2` | `rgb(199, 192, 178)` | Subtle row dividers |

### 2.2 Colour — Dark mode ("Obsidian")

| Stitch token | Tailwind name | Hex | RGB | Documented usage |
|---|---|---|---|---|
| `canvas` | `dark-surface` | `#121215` | `rgb(18, 18, 21)` | App background canvas |
| `card` | `dark-surface-container-lowest` | `#1C1C21` | `rgb(28, 28, 33)` | Elevated cards, dialogs, bottom bar |
| `surface-low` | `dark-surface-container-low` | `#24242B` | `rgb(36, 36, 43)` | Input wells, secondary chips, progress tracks |
| `surface-mid` | `dark-surface-container` | `#2C2C35` | `rgb(44, 44, 53)` | Focused input background |
| `surface-high` | `dark-surface-container-high` | `#363642` | `rgb(54, 54, 66)` | Disabled tracks |
| `text` | `dark-on-surface` | `#F5F3EE` | `rgb(245, 243, 238)` | Primary headings, labels, amounts |
| `text-muted` | `dark-on-surface-variant` | `#A8A49B` | `rgb(168, 164, 155)` | Subtitles, hints, timestamps |
| `border` | `dark-outline` | `#454552` | `rgb(69, 69, 82)` | 2 px card/input borders |
| `shadow` | `dark-ink` | `#000000` | `rgb(0, 0, 0)` | Hard offset shadows and accent borders |

### 2.3 Colour — shared brand and semantic accents

| Stitch token | Hex | Foreground (`on-*`) | Documented usage |
|---|---|---|---|
| `primary` | `#E8B931` | `#111111` | Primary CTAs, active tab pill, progress fill |
| `accent-green` | `#4BAE6F` | `#111111` | Verified status, positive deltas, active toggles |
| `accent-cyan` | `#5CA4C9` | `#111111` | Analytics bars, scanning status, time pills |
| `accent-pink` | `#E06C88` | `#111111` | Lending/Due pod, Lended tag, error badges |
| `accent-purple` | `#8D86C9` | `#111111` | Profile monogram avatar, secondary category bars |
| `accent-amber` | `#E8CE82` | `#111111` | Pending pod folder tab, selected category chip |
| `error` | `#BA1A1A` | `#FFFFFF` | Destructive text / error fill |
| `error-container` | `#F2C4C0` | `#93000A` | Error banner background |

### 2.4 Colour tokens that exist only in the HTML Tailwind config

These are in **both** supplied HTML files but **not** in `tokens_track_pay.md`. Their usage is undocumented. Do not adopt them without a decision.

| Tailwind name | Hex | Note |
|---|---|---|
| `primary-container` | `#EDD07A` | No screen uses it in the supplied HTML |
| `on-primary-container` | `#111111` | |
| `secondary` | `#6E5D20` | |
| `on-secondary` | `#FFFFFF` | |
| `secondary-container` | `#E8DCB8` | |
| `on-secondary-container` | `#1F1B11` | |
| `tertiary` | `#006970` | |
| `on-tertiary` | `#FFFFFF` | |
| `tertiary-container` | `#A7DCE3` | |
| `on-tertiary-container` | `#002022` | |
| `outline` | `#111111` | Same as `ink` in Light |
| `outline-variant` | `#C7C0B2` | Same as `divider` |
| `shadow` | `#111111` | Shadows are hard-coded in the `<style>` block instead |
| `dark-ink` | `#000000` | |
| `dark-outline-variant` | `#2E2E38` | Dark row dividers; **not** in `tokens_track_pay.md` |

Additional notes:

- The handoff says Light is the **default**. The current app seeds `'dark'` on first launch (`src/ui/useTheme.tsx`). This is a conflict and an open question.
- `error-container` foreground is `#93000A`, which is not the same as `error` `#BA1A1A`.
- `accent-pink` is used both for Lending and for **error badges**; `error`/`error-container` are separate. Do not collapse them.
- No `positiveTint`, `cautionTint`, `negativeTint`, `primaryFill`, `primaryText`, `onNegative`, `borderSoft`, `borderActive`, `glow`, `focusRing`, `disabledOpacity` tokens exist in the Stitch sheet. These current tokens become orphans or need a mapping decision.

### 2.5 Typography

- **UI / headings:** Plus Jakarta Sans, weights 500, 600, 700, 800.
- **Numeric / amounts / dates:** JetBrains Mono with tabular numerals, weights 500, 600, 700.
- Current `app/_layout.tsx` loads Plus Jakarta Sans **400, 500, 600, 700** and JetBrains Mono 500, 600, 700. Stitch needs **800**; 400 is no longer in the Stitch scale. Font loading change needs approval.

| Token | Font | Size | Weight | Line height | Letter spacing |
|---|---|---|---|---|---|
| `display-lg` | Plus Jakarta Sans | `36px` | 800 | `40px` | `-0.75px` |
| `display-lg-mobile` | Plus Jakarta Sans | `28px` | 800 | `32px` | `-0.5px` |
| `headline-lg` | Plus Jakarta Sans | `24px` | 700 | `28px` | `-0.25px` |
| `headline-md` | Plus Jakarta Sans | `20px` | 700 | `24px` | `-0.2px` |
| `title-md` | Plus Jakarta Sans | `16px` | 700 | `20px` | `0px` |
| `body-md` | Plus Jakarta Sans | `14px` | 500 | `20px` | `0px` |
| `body-sm` | Plus Jakarta Sans | `12px` | 500 | `16px` | `0px` |
| `label-lg` | Plus Jakarta Sans | `14px` | 700 | `18px` | `0.1px` |
| `label-sm` | Plus Jakarta Sans | `12px` | 700 | `14px` | `0.3px` |
| `mono-lg` | JetBrains Mono | `24px` | 700 | `28px` | `-0.5px` |
| `mono-md` | JetBrains Mono | `14px` | 600 | `18px` | `0px` |
| `mono-sm` | JetBrains Mono | `12px` | 600 | `14px` | `0px` |

Mapping note: the Stitch scale has **no 400 weight**. Current `tokens.fontBody` is `PlusJakartaSans_400Regular`; the nearest Stitch body style is 500. Switching body text from 400 to 500 changes every screen's weight.

### 2.6 Spacing, radii, elevation, motion, icons

**Spacing (verbatim):**

| Token | Value |
|---|---|
| `gutter-xs` | `4px` |
| `gutter-sm` | `8px` |
| `gutter-md` | `12px` |
| `gutter-lg` | `16px` |
| `gutter-xl` | `24px` |
| `section` | `24px` |
| `page-margin` | `16px` |

**Radii (verbatim):**

| Token | Value | Usage |
|---|---|---|
| `sm` | `8px` | Inputs, inner badges |
| `DEFAULT` / `md` | `12px` | Cards, buttons |
| `lg` | `16px` | Dialogs, splash icon |
| `xl` | `20px` | Present in config; not used in supplied HTML |
| `full` | `9999px` | Pills, avatars, toggles |

**Elevation — neo-brutalist hard shadow (verbatim prose):**

| Token | Light | Dark | Pressed |
|---|---|---|---|
| `brutal-shadow` | `2px solid border` + `3px 3px 0px #111111` | `2px solid border` + `3px 3px 0px #000000` | `translate(2px, 2px)`, shadow collapses to `1px 1px 0px` |
| `brutal-shadow-sm` | `2px solid border` + `2px 2px 0px #111111` | `2px solid border` + `2px 2px 0px #000000` | Same pressed rule |

**HTML discrepancy (record, do not silently choose):**

- `track_pay_add_edit_payment.html` defines `.brutal-shadow { box-shadow: 4px 4px 0px #111111; }` (line 125), while `track_pay_ui_states_gallery.html` defines the same class as `3px 3px 0px #111111` and `tokens_track_pay.md` says **3px**. The Add/Edit dialog is therefore inconsistent with the token sheet by 1 px.
- Add/Edit also defines `.brutal-btn:active:not(:disabled) { transform: translate(2px, 2px); box-shadow: 1px 1px 0px #111111; }`. The states gallery does not define `.brutal-btn`. Only Add/Edit demonstrates a pressed state.
- The prose says "2px solid border" is part of the elevation token. In React Native this becomes `borderWidth: 2` plus a shadow/elevation approximation; RN has no CSS box-shadow.

**Motion (verbatim):**

| Token | Duration | Timing | Delay |
|---|---|---|---|
| `state-change` | `80ms` | `ease-out` | `0ms` |
| `surface-enter` | `180ms` | `cubic-bezier(0.2, 0, 0, 1)` | `0ms` |
| `surface-exit` | `120ms` | `cubic-bezier(0.3, 0, 1, 1)` | `0ms` |

**Icon sizes (`lucide-react-native`, `strokeWidth={2}`):**

| Size | Usage |
|---|---|
| `16px` | Inline chip icons |
| `20px` | List / button / tab icons |
| `24px` | Header actions |
| `32–40px` | Empty states and splash |

### 2.7 State inventory from `track_pay_ui_states_gallery.html`

This is the only supplied state sheet. It contains **no dark-mode classes** and **no keyboard-open example**.

| State | Exact structure | Values |
|---|---|---|
| Page shell | `min-h-[884px]`, `max-w-md`, `px-page-margin`, `py-gutter-xl`, `flex-col`, `gap-gutter-lg` | `bg-surface`, text `on-surface` |
| Empty | Card `brutal-shadow bg-surface-container-lowest border-2 border-ink rounded p-gutter-lg flex-col items-center text-center gap-gutter-sm` | 48×48 circle `bg-surface-container-low border-2 border-ink`; icon `receipt_long` at `text-title-md` (20 px); title `No payments yet` `title-md`; body `Share a UPI screenshot or add one manually to begin.` `body-sm` muted |
| Loading | Card `p-gutter-lg gap-gutter-sm`; row `flex justify-between` | `Scanning receipt…` `title-md`; `65%` `mono-sm` muted; track `h-3` (12 px), `bg-surface-container-low`, `border-2 border-ink`, `rounded-full`, `overflow-hidden`; fill `w-2/3`, `bg-accent-cyan`, `border-r-2 border-ink` |
| Error | Card `bg-error-container text-on-error-container border-2 border-ink rounded p-gutter-lg flex items-center justify-between gap-gutter-md` | Title `Could not read receipt` `title-md`; body `Try scanning again or enter details manually.` `body-sm`; button `Scan again` `brutal-shadow-sm bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm px-gutter-md py-gutter-xs label-sm` |
| Disabled button | `bg-surface-container-high text-on-surface-variant border-2 border-outline-variant rounded py-gutter-sm label-lg opacity-70 cursor-not-allowed` | Label `Start scanning`; **no shadow**; border uses `outline-variant` `#C7C0B2` |
| Selected | `brutal-shadow-sm bg-primary text-on-primary border-2 border-ink rounded py-gutter-sm px-gutter-md flex items-center justify-center gap-gutter-xs` | `mono-sm` `1` + `label-lg` `Selected` |
| 130% font scale | Card `p-gutter-lg gap-gutter-xs` | `label-sm` uppercase `130% FONT SCALE`; `headline-md` `Spend on May`; `mono-lg` `₹18,450` |

Missing from the gallery but required by the prose/spec: focused input, keyboard-open, long text, loading skeleton, dark equivalents, hover (web only).

---

## 3. Token mapping — Stitch → current `src/ui/theme.ts`

`src/ui/theme.ts` currently exposes only: `canvas`, `card`, `container`, `interactive`, `border`, `primary`, `onPrimary`, `positive`, `caution`, `negative`, `text`, `textSecondary`, `textMuted`, `positiveTint`, `cautionTint`, `negativeTint`, `scrim`, `fontDisplay`, `fontHeading`, `fontBody`, `fontNumeric`. It has **no** radii, spacing, type scale, shadows, motion or icon-size tokens.

Current values are `dark / light`.

| Stitch token | Current token | Classification | Current value (dark / light) | Proposed Stitch value (dark / light) |
|---|---|---|---|---|
| `canvas` | `canvas` | **CONFLICT** | `#07090e` / `#f8fafc` | `#121215` / `#ECE8DE` |
| `card` | `card` | **CONFLICT** | `#131924` / `#ffffff` | `#1C1C21` / `#F7F5EF` |
| `surface-low` | `container`, `interactive` | **CONFLICT** | `#0f131c` / `#f1f5f9` (both) | `#24242B` / `#E5E0D5` |
| `surface-mid` | — | **NEW** | — | `#2C2C35` / `#DCD6C9` |
| `surface-high` | — | **NEW** | — | `#363642` / `#D1CBBF` |
| `text` | `text` | **CONFLICT** | `#f8fafc` / `#0f172a` | `#F5F3EE` / `#111111` |
| `text-muted` | `textSecondary` + `textMuted` | **CONFLICT / SPLIT** | `#94a3b8` + `#7f8da3` / `#475569` + `#52627a` | one token `#A8A49B` / `#555044`; decide whether `textSecondary` becomes an alias or is removed |
| `border` | `border` | **CONFLICT** | `#232936` / `#e2e8f0` | `#454552` / `#111111` |
| `divider` | — | **NEW** | — | dark `#2E2E38` (HTML only) / `#C7C0B2`; the prose lists divider only for Light |
| `primary` | `primary` | **CONFLICT** | `#38bdf8` / `#0284c7` | `#E8B931` / `#E8B931` |
| `on-primary` | `onPrimary` | **CONFLICT** | `#07090e` / `#ffffff` | `#111111` / `#111111` |
| `accent-green` | `positive` | **CONFLICT** | `#34d399` / `#059669` | `#4BAE6F` / `#4BAE6F` |
| `accent-cyan` | — (sometimes uses `primary`) | **NEW** | — | `#5CA4C9` / `#5CA4C9` |
| `accent-pink` | — (closest `negative`) | **NEW / CONFLICT** | `#f87171` / `#dc2626` (negative) | `#E06C88` / `#E06C88`; keep `negative` for destructive actions |
| `accent-purple` | — | **NEW** | — | `#8D86C9` / `#8D86C9` |
| `accent-amber` | `caution` | **CONFLICT** | `#fbbf24` / `#b45309` | `#E8CE82` / `#E8CE82` |
| `error` | `negative` | **CONFLICT** | `#f87171` / `#dc2626` | `#BA1A1A` / `#BA1A1A`; foreground `#FFFFFF` |
| `error-container` / `on-error-container` | `negativeTint` (closest) | **CONFLICT / NEW PAIR** | `rgba(248,113,113,0.12)` / `#fef2f2` | `#F2C4C0` / `#93000A` |
| `shadow` / `dark-ink` | — | **NEW** | — | `#111111` / `#000000` |
| `primary-container`, `secondary*`, `tertiary*`, `outline`, `outline-variant`, `dark-outline-variant` | — | **NEW (undocumented)** | — | HTML config only; no usage; do not adopt without approval |
| `positiveTint`, `cautionTint`, `negativeTint` (current) | — | **ORPHAN** | dark: rgba tints; light: `#ecfdf5`, `#fffbeb`, `#fef2f2` | No Stitch equivalent; decide keep/retire |
| `primaryFill`, `primaryText`, `onNegative`, `borderSoft`, `borderActive`, `glow`, `focusRing`, `disabledOpacity` (current docs) | — | **ORPHAN / CONFLICT** | see `DESIGN-TOKENS.md` | No Stitch equivalent; current docs remain the fallback until a decision |
| `scrim` | `scrim` | **CONFLICT / GAP** | `rgba(7,9,14,0.75)` / `rgba(15,23,42,0.40)` | Stitch says `surface-mid` is the "dialog backdrop scrim base" but gives no opacity; exact scrim value missing |
| `fontDisplay` | `fontDisplay` | **CHANGED ROLE** | `JetBrainsMono_700Bold` | Stitch `display-lg` is Plus Jakarta Sans 800; display is no longer mono |
| `fontHeading` | `fontHeading` | **SAME FAMILY / WEIGHT GAP** | `PlusJakartaSans_700Bold` | Plus Jakarta Sans 700/800 needed |
| `fontBody` | `fontBody` | **CHANGED WEIGHT** | `PlusJakartaSans_400Regular` | Stitch body is 500; 400 is not in the scale |
| `fontNumeric` | `fontNumeric` | **SAME** | `JetBrainsMono_600SemiBold` | JetBrains Mono 500/600/700 |
| Type scale | — | **NEW** | only variant names, no sizes | 12 tokens in §2.5 |
| Spacing / radii | — | **NEW** | inline numbers today | §2.6 |
| Shadows | — | **NEW** | none | §2.6 |
| Motion | — | **NEW** | none | §2.6 |
| Icon sizes | — | **NEW** | inline 14/18/20/36 today | 16 / 20 / 24 / 32 / 40 |

### 3.1 Token conflicts that change the app's visual meaning

1. **Primary changes from cyan/blue to yellow.** `tokens.primary` is used for the gauge, progress fill, links, active tab, focus, and button fill. In the Stitch system yellow is a fill/accent only, and text on it is dark. Every `tokens.primary` text use must be reviewed for contrast.
2. **Light `border` becomes `#111111` and 2 px.** Current light borders are `#e2e8f0` 1 px. Every card, field and divider becomes a hard ink outline.
3. **Light canvas becomes warm beige `#ECE8DE`.** Current `#f8fafc` is near-white.
4. **Dark canvas becomes near-black `#121215`.** Current `#07090e`; cards move from `#131924` to `#1C1C21`.
5. **`textSecondary` and `textMuted` collapse into one `text-muted`.** Current code uses both deliberately (`textSecondary` for labels, `textMuted` for hints). A single token loses a level.
6. **`negative` and `accent-pink` are different roles.** Destructive delete/error uses `error` `#BA1A1A`; lending uses `accent-pink` `#E06C88`. Current `StatusTag` maps `Failed` and delete to `negative`; `Lended` uses `interactive`.
7. **`caution` becomes a pale amber `#E8CE82`.** Current `caution` is used for the "Not verified" marker and 80% warning. On a pale background it may not pass text contrast; measure before using it as text.
8. **`positive` `#4BAE6F` with dark text `#111`** differs from current `#34d399` / `#059669` with light text on some surfaces.

**No value above is approved.** The owner must approve the full retheme, or choose a partial adoption (e.g., keep current semantic colours and adopt only layout/components).

---

## 4. Components (all 8 from `components_track_pay.md`)

Global rule: neo-brutalist styling, `2px solid border`, hard offset shadow (`3px` cards/buttons, `2px` chips/icon buttons), minimum 44 px tap targets.

### 4.1 `BrutalButton`

| Item | Detail |
|---|---|
| Variants | `primary` (`bg-primary`, `text-on-primary`), `secondary` (`bg-card`, `text-text`), `icon` (`40–44px` square), `with-icon` (leading `20px` Lucide icon + label) |
| Props | `label`, `variant`, `icon`, `disabled`, `loading`, `onPress`, `accessibilityLabel` |
| Default | `3px` offset shadow |
| Pressed | `translate(2px,2px)`, `1px` shadow, `80ms` |
| Focused | `2px` primary ring |
| Disabled | `bg-surface-high`, `opacity: 0.7`, no shadow |
| Used in | All screens and dialogs |
| Current app equivalent | `src/ui/Button.tsx` (primary/secondary/danger/text, min 44, radius 8, no border/shadow/icon/loading) |
| Diff | New variant `icon`, loading state, icon prop, focus ring, pressed transform, 2 px border + shadow |

### 4.2 `BrutalCard`

| Item | Detail |
|---|---|
| Variants | `elevated` (`bg-card`, `12px` radius, `16px` padding), `action` (footer button row), `interactive` (clickable row/card), `folder-tabbed` (`12px` tall coloured top tab, `rounded-t-sm`, flush above card) |
| Props | `tabColor` (optional), `padding` (`12px` or `16px`), `onPress` |
| Default | shadow + 2 px border |
| Pressed | `-translate-y-0.5` **or** `translate(2px,2px)` (the sheet gives two alternatives; pick one per component) |
| Used in | Home (SpendCard, Pending Pod, Lending Pod), Analytics, Settings, LendingDetails |
| Current app equivalent | `src/ui/Card.tsx` (card fill, 1 px border, 16 radius, 16 padding; no variants, no press, no tab) |
| Diff | New folder tab, press states, padding prop, 12 radius option, 2 px border |

### 4.3 `TopBar`

| Item | Detail |
|---|---|
| Structure | Fixed/sticky `56px` + `insets.top` safe area. Left: `36px` yellow `ScanQrCode` badge + `"Track Pay"` (`20px` bold). Right: `44×44` circular monogram avatar (`AK`, `bg-accent-purple`) |
| Props | `initials`, `onProfilePress` |
| Used in | Home, Analytics, History, Settings |
| Current app equivalent | `src/ui/TopBar.tsx` (text-only "Track Pay" + text "Profile" button, own top inset, 1 px bottom border) |
| Diff | Add icon badge, avatar circle, 56 px height, 20 px title; profile text becomes initials. `initials` is a new prop; current app has no initials source in TopBar |

### 4.4 `TabBar`

| Item | Detail |
|---|---|
| Structure | Fixed bottom bar (`64px` + `insets.bottom`), `bg-card`, `border-t-2 border-border`. 4 equal columns (`Home`, `Analytics`, `History`, `Settings`), each `>=44px` tall with `20px` Lucide icon + `12px` bold label |
| States | Active tab gets `bg-primary text-on-primary border-2 border-ink brutal-shadow-sm rounded-sm` |
| Used in | Home, Analytics, History, Settings |
| Current app equivalent | `src/ui/TabBar.tsx` (text labels only, 44 min height, 1 px top border, active colour only, bottom inset) |
| Diff | Add icons, pill background/border/shadow on active, 64 px height, label style; keep 4 tabs, route behaviour and edge-swipe |

### 4.5 `PayRow`

| Item | Detail |
|---|---|
| Structure | Horizontal card (`12px` radius, `16px` padding, `brutal-shadow-sm`). Left: `40px` circular monogram (`bg-accent-green`/`cyan`/`pink`). Payee (`16px` bold). `₹{amount} · {category} · {date}` (`12px` JetBrains Mono tabular). Right: `StatusTag` pill (`Verified`, `Not verified`, `Lended`) |
| Props | `payee`, `amountPaise`, `category`, `date`, `status`, `onPress` |
| Used in | Home, History |
| Current app equivalent | `src/ui/PayRow.tsx` (12 radius, 1 px border, 12 padding, 44 circle, name 14, amount/category line, StatusTag, date, optional notVerified) |
| Diff | 40 px avatar with colour, 16 px padding, 16 px payee, one mono meta line, new status pills, 2 px border/shadow; prop shape already close |

**Conflict:** the component sheet's statuses are `Verified`, `Not verified`, `Lended`. The current `StatusTag` statuses are `Done`, `Failed`, `Pending`, `Lended`, plus a separate "Not verified" muted line. The current app retired the "Not verified" flow in 2026-11-18 (Verify creates `reviewed = true`). The Stitch copy still has "Verified"/"Not verified". Decide whether the marker returns.

### 4.6 `BrutalToggle`

| Item | Detail |
|---|---|
| Variants | `standard` (`48×28px` pill track, `20px` thumb), `with-label`, `with-description` |
| States | Off: `bg-surface-high`, thumb `translate-x-0`. On: `bg-accent-green` or `bg-primary`, thumb `translate-x-5` |
| Used in | Settings (Limit, Daily reminder) |
| Current app equivalent | `src/ui/Toggle.tsx` wraps the native `Switch`; 44 min target; track `border`/`primary`, thumb `textMuted`/`onPrimary` |
| Diff | Custom-drawn track/thumb instead of native Switch, or restyle native Switch (thumb translation is native; exact 20 px thumb may not be controllable). A custom toggle is new interaction code and needs approval |

### 4.7 `CategoryChip`

| Item | Detail |
|---|---|
| Structure | Pill (`rounded-full`, `border-2 border-border`, `px-3 py-1`), `16px` Lucide icon + `12px` bold label |
| States | Default `bg-surface-low`; selected `bg-accent-amber` or `bg-accent-pink` for Lending |
| Used in | PendingCard, AddPaymentDialog |
| Current app equivalent | `src/ui/Chip.tsx` (pill, 1 px border, 8 px horizontal/4 px vertical, selected uses primary border/text, optional icon, 44 min press target) |
| Diff | 2 px border, 12 px horizontal/4 px vertical, selected solid fills, icon at 16 px, label-sm |

**HTML-confirmed Add/Edit:** chips are `inline-flex items-center gap-gutter-xs border-2 border-ink rounded-full px-gutter-md py-gutter-xs label-sm`; Food uses `bg-accent-amber`, Lending `bg-accent-pink`, the rest `bg-surface-container-low`. **The HTML shows both Food and Lending selected at once**, which a single-select category cannot do. Treat the HTML as a visual state showcase, not a valid state.

### 4.8 `DialogShell`

| Item | Detail |
|---|---|
| Structure | Centred card (`max-w: 420px`, `16px` radius, `16px` padding, `2px` border, `4px` offset shadow) over translucent scrim. Top-right `36–44px` circular `X`. Keyboard-safe scrollable body |
| Used in | Add/Edit Payment, Export Choices, Import Merge/Replace, Repay, Delete Confirmation, PDF Month Picker |
| Current app equivalent | `src/ui/Dialog.tsx` (max width 420, 16 radius, 1 px border, 24 padding, 36 close, scrim, iOS/Android keyboard avoiding, scroll, backdrop/Back dismiss, optional footer) |
| Diff | 2 px border, 16 padding (was 24), 4 px hard shadow, 44 close target, title from headline-md; keep dismissal and keyboard behaviour |

**HTML-confirmed Add/Edit shell:** wrapper `min-h-[884px] bg-surface-container max-w-md mx-auto px-page-margin py-gutter-xl flex flex-col justify-center`; card `brutal-shadow bg-surface-container-lowest border-2 border-ink rounded-lg p-gutter-lg flex flex-col gap-gutter-md`. On React Native the `min-h`/centring wrapper becomes the modal backdrop.

### 4.9 Component usage matrix

| Component | Splash | Onboarding | TopBar | TabBar | Home | Analytics | History | Settings | Verify Grid | Pending Card | Lending | Dialogs |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| BrutalButton | — | Yes | — | — | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| BrutalCard | — | Yes | — | — | Yes | Yes | Yes | Yes | Yes | Yes | Yes | — |
| TopBar | — | — | Yes | — | Yes | Yes | Yes | Yes | — | — | — | — |
| TabBar | — | — | — | Yes | Yes | Yes | Yes | Yes | — | — | — | — |
| PayRow | — | — | — | — | Yes | — | Yes | — | — | — | — | — |
| BrutalToggle | — | — | — | — | — | — | — | Yes | — | — | — | — |
| CategoryChip | — | — | — | — | — | — | — | — | Yes | Yes | — | Yes |
| DialogShell | — | — | — | — | — | — | — | — | — | — | Yes | Yes |

---

## 5. Screen-by-screen specification

All screens are a single phone column, 390–392 px reference, `min-h-screen`, content scrolling, page margin 16, and ≥44 px tap targets. Each tab screen has `TopBar` + scrollable main + fixed `TabBar`. `pb: 96px` leaves room for the tab bar. Safe areas: top comes from `TopBar`/`insets.top`; bottom from `TabBar`/`insets.bottom`. The current app implements the same inset model through `Screen`, `TopBar`, `TabBar` (Track A 2.2a).

### 5.1 Splash (`src/ui/Splash.tsx`)

Source: `design_spec_track_pay.md` §1 + tokens. **No HTML supplied.**

| Item | Exact spec |
|---|---|
| Purpose | Initial boot while SQLite/storage ledger hydrates |
| Opens | Cold start; auto-navigates to Onboarding (first run) or Home (returning) |
| Layout | Full-height centred flex column; `px: 16px`, `py: 24px`; safe-area top/bottom |
| 1. Version badge | Top-right; `badge`; copy `"v2.4"`; `bg-accent-amber`; `text-on-accent-amber`; `border-2 border-ink`; `rounded-full`; `px: 8px`; `py: 2px`; JetBrains Mono 12/14, 600 |
| 2. App mark | `card`; `96×96px`; `rounded-lg` 16; `bg-primary`; `border-2 border-ink`; `4px` shadow; centred `ScanQrCode` `40px`, `#111111` |
| 3. App name | `"Track Pay"`; Plus Jakarta Sans 36/40, 800; `text-text` |
| 4. Tagline | `"Scan UPI receipts. Own your spend."`; Plus Jakarta Sans 14/20, 500; `text-text-muted` |
| 5. Progress | `max-w: 320px`; `h: 16px`; `rounded-full`; `bg-card`; `border-2 border-ink`; fill `bg-accent-green`; `2px` right border; caption `"Loading ledger…"` JetBrains Mono 12 |
| States | Loading only; no error state specified |
| Accessibility | App mark decorative? Not specified. Caption/live text: not specified. 44 px not relevant (no controls) |
| Conflicts | Version `v2.4` vs `app.json` `version: "1.0.0"`; tagline/caption not in current copy; current splash has only app name + 6 px indeterminate bar; `4px` shadow vs token `3px` |
| Current code | `src/ui/Splash.tsx`: app name 32/600, indeterminate 6 px bar `60%` wide, no mark/tagline/version/caption |

### 5.2 Onboarding (`app/onboarding.tsx`)

Source: §2 + tokens. **No HTML supplied.**

| Item | Exact spec |
|---|---|
| Purpose | Local-only profile setup (first name, optional surname) |
| Opens | First launch after Splash; leaves to Home on Continue or Skip for now |
| Layout | Vertical flex column; `px: 16px`, `py: 16px`, `gap: 16px`; keyboard-safe `ScrollView` |
| 1. Header row | Step badge `"Step 1 of 1"`: `rounded-full`, `bg-card`, `border-2`. `Skip for now` button: `min-h: 44px`, `px: 12px`, `rounded-sm`, `bg-card`, `border-2`, Plus Jakarta Sans 14/18, 700; `accessibilityLabel="Skip onboarding"` |
| 2. Title / subtitle | `"Set up your profile"` 28/32, 800; `"Stored locally on your device. No account needed."` 14/20, 500, `text-text-muted` |
| 3. Greeting preview | Folder-tabbed: `12px` cyan top tab + `card` (`p: 16px`, `gap: 12px`, `rounded` 12). Left `56×56` circular avatar (`bg-accent-purple`, `2px` border, initials `"AK"`, 20/24, 700). Right `"Preview"` 12/14, 700 + `"Good morning, {name}"` 20/24, 700 |
| 4. Name form card | `card` (`p: 16px`, `gap: 12px`). `First name` input: `min-h: 44px`, `bg-surface-low`, `border-2`, `rounded-sm`, `px: 12px`, 14/20, 500; focus `ring-2 ring-primary`. `Surname (optional)` input: same |
| 5. Continue | Bottom-pinned `button`; `w-full`; `min-h: 48px`; `bg-primary`; `text-on-primary`; `rounded` 12; `border-2`; `ArrowRight` 20; `"Continue"` 14/18, 700 |
| States | Saving: both buttons disabled (current behaviour). No error state specified. Preview updates live (current behaviour) |
| Accessibility | Skip label "Skip onboarding"; fields labelled; Continue label; keyboard-safe |
| Conflicts | `"Step 1 of 1"` was explicitly retired in COPY.md and must not return without approval; `"Surname (optional)"` vs current `"Surname"`; avatar "AK" hardcoded vs profile initials; title/subtitle/preview strings are new |
| Current code | Skip text button, two fields, plain Card preview, primary Continue; no header badge/title/avatar/preview label |

### 5.3 TopBar and TabBar (`src/ui/TopBar.tsx`, `src/ui/TabBar.tsx`)

Source: §3 + components. **No HTML supplied.**

**TopBar**

| Item | Exact spec |
|---|---|
| Padding | `pt: insets.top + 16px`, `pb: 12px`, `px: 16px` |
| Height | Components says `56px` + `insets.top` |
| Left | `36×36px` `bg-primary` icon box, `ScanQrCode` `20px`, + `"Track Pay"` 20/24, 700 |
| Right | `44×44px` circular monogram button (`bg-accent-purple`, `"AK"`, 14/18, 700, `accessibilityLabel="Profile"`, taps to Settings) |
| Current | Text "Track Pay" + text "Profile" button; 1 px bottom border; no icon/avatar |

**TabBar**

| Item | Exact spec |
|---|---|
| Position | Fixed bottom, `z-20`, `pb: insets.bottom + 8px`; components says `64px` + `insets.bottom` |
| Surface | `bg-card`, `border-t-2 border-border` |
| Columns | 4 equal (`Home`, `Analytics`, `History`, `Settings`) |
| Item | `min-h: 44px`, `20px` Lucide icon + 12/14, 700 label |
| Selected | `bg-primary text-on-primary border-2 border-ink brutal-shadow-sm rounded-sm` |
| Gesture | Horizontal edge-swipe between tabs |
| Current | Text-only labels, active colour only, 1 px top border, swipe already implemented (`TabSwipeNav`) |

### 5.4 Home (`app/(tabs)/index.tsx`)

Source: §4 + tokens. **No HTML supplied.** This is the most detailed prose screen.

Layout: `TopBar` + scrollable main (`px: 16px`, `pb: 96px`, `gap: 16px`) + fixed `TabBar`.

| # | Section | Exact elements |
|---|---|---|
| 1 | Greeting row | `"Good morning, {name}"` 28/32, 800; month pill `"{Month} {Year}"`, `bg-card`, `border-2`, `rounded-full`, `px: 12px`, `py: 4px`, 12/14, 700 |
| 2 | SpendCard (folder-tabbed) | `12px` primary top tab + `card` (`p: 16px`, `gap: 12px`). Header: `"Spend on {Month}"` 16/20, 700 + status badge `"{percent}% used"`, `bg-accent-green`, `rounded-full`, JetBrains Mono 12. Amount row: `"₹18,450"` JetBrains Mono 24/28, 700 tabular + `"of ₹25,000 limit"` 12. Progress: `h: 16px`, `rounded-full`, `bg-surface-low`, fill `bg-primary`. Footer: `"₹6,550 left"` 12 mono + `"Excludes lending"` 12 |
| 3 | Analytics glance | Header `"Analytics glance"` + `"Analytics →"` link (`min-h: 44px`). 3-column grid (`gap: 8px`): `Daily avg` (`₹615`), `Top cat` (`Food`), `Vs {prevMonth}` (`-8%`) |
| 4 | Pending pod (folder-tabbed) | `12px` amber top tab + `card` (`p: 16px`, `gap: 12px`). Count badge `4`, `"Pending receipts"`, `"See all"` link. 4-column thumbnail strip (`h: 56px`, `rounded-sm`, `border-2`). Full-width `"Start scanning"` button (`min-h: 44px`, `ScanLine` 20) → VerifyPending |
| 5 | Entry actions | 2-column grid (`gap: 12px`): `"Add screenshot"` (`bg-primary`, `Camera` 20, `min-h: 48px`) + `"Add manually"` (`bg-card`, `Pencil` 20, `min-h: 48px`) → AddPaymentDialog. Muted hint: `"Pay in any UPI app and share the screenshot here."` 12 |
| 6 | Lending / Due pod | Interactive `card` (`p: 12px`, `min-h: 44px`) with `Handshake` 20 on `bg-accent-pink`, `"Lending / Due"`, `"{count} borrowers pending"`, `"₹4,200 →"` JetBrains Mono 14 → LendingDetails |
| 7 | Recent payments | Header `"Recent payments"` + `"History →"`. Up to 5 `PayRow` cards (tap → AddPaymentDialog in Edit mode). Empty: centred card with `ReceiptText` 32 and `"No payments yet. Share a UPI screenshot or add one manually to begin."` |
| 8 | TabBar | Fixed |

States: no-limit SpendCard (only label + spent amount); over-limit; last day; pending empty/all scanned; recent empty; loading not specified. Safe areas as shell. Accessibility: `"See all"`/`"Analytics →"` links must have 44 px targets; thumbnail labels.

Conflicts worth flagging:

- Sample values in the spec (`₹18,450`, `₹25,000`, `₹6,550`, `₹615`, `-8%`) differ from the app's canonical A9 sample (`₹3,630`, `₹15,000`, `₹11,370`, `₹330`). They are illustrative; do not change domain math.
- `"Excludes lending"` is new copy and a semantic claim; lending is already separate, but the text must be approved.
- `"Add screenshot"` vs current `"Select receipts from gallery"` and COPY.md `"Add from screenshot"`.
- `"See all"` vs current `"See all screenshots"`.
- `"Analytics glance"` vs current `"This month at a glance"`.
- The Home design includes a `"Start scanning"` control inside the Pending pod; current `PendingPod` shows it only when `unscanned` exist and hides the pod otherwise (summary card). Keep current behaviour unless changed.
- Current `SpendCard` has no gauge/radial; the Stitch Home uses a 16 px linear bar. No gauge is specified here (the locked `DESIGN.md` Home uses a radial gauge). This is a **design conflict** between `DESIGN.md` and the Stitch spec.

### 5.5 Analytics (`app/(tabs)/analytics.tsx`)

Source: §5 + tokens. **No HTML supplied.**

Layout: `TopBar` + scrollable main (`px: 16px`, `pb: 96px`, `gap: 16px`) + `TabBar`.

| # | Section | Exact elements |
|---|---|---|
| 1 | Title | `"Analytics"` 28/32, 800 + `"Based on payments recorded in {Month} {Year}"` 12 |
| 2 | Lending pod | `"Lending / Due"` + `"₹4,200 →"` + horizontal scrollable borrower chips (`"Rohan · ₹2,500"`, `"Priya · ₹1,700"`) |
| 3 | Limit & Pace card | Progress bar + 2-column grid (`Daily avg`, `Projected`) |
| 4 | Categories card | 5 horizontal progress bars (`Food & Dining`, `Travel & Transit`, `Groceries`, `Bills & Utilities`, `Shopping`) with JetBrains Mono rupee totals |
| 5 | 6-Month Trend & Top Payees | 6-column vertical bar chart (`h: 80px`, `border-2`, `rounded-t-sm`) + `"Limit ₹25k"` + top payee summary row |
| 6 | Weekday bars & Calendar | 7-bar weekday distribution + month calendar grid with `"{Month} ▾"` picker (`min-h: 44px`), highest/lowest spend days and today highlighted |

States: no-limit (limit card absent? not stated), zero spend (`"No spending this month"` per `DESIGN.md`), empty categories. Not specified in Stitch.

Conflicts:

- Stitch Analytics has **no trajectory chart**. Current app has `TrajectoryChart` as a primary section (`DESIGN.md` §1 Analytics item 4). Do we keep it? Open question.
- Stitch has `"Monthly limit & pace"`, `"Categories"`, `"6-month trend"`, `"Top payee: {payee}"`; current copy has different headings and a "Based on payments recorded in Track Pay" line.
- Current app has no limit card on Analytics; current `AnalyticsScreen` renders a title, line, lending pod, trajectory, three text pace lines, category bars, weekday bars, top payees, monthly trend, calendar.
- The design spec's `"₹4,200 →"` and `"{count} borrowers pending"` duplicate Home; current `LendingPod` with `showBorrowers` shows a mini-list, not chips.
- Calendar `"{Month} ▾"` picker: current `MonthCalendar` uses its own month navigation, not this picker.

### 5.6 History (`app/(tabs)/history.tsx`)

Source: §6 + tokens. **No HTML supplied.**

Layout: `TopBar` + scrollable main (`px: 16px`, `pb: 96px`, `gap: 16px`) + `TabBar`.

| # | Element | Exact spec |
|---|---|---|
| 1 | Header row | `"History"` 28/32, 800 + `"Export data"` secondary button (`min-h: 44px`, `Download` 20) → Export dialog |
| 2 | Search | `min-h: 44px`, `Search` 20, placeholder `"Search payee, note or category"` |
| 3 | Date filter row | 2-column grid (`From` / `To` date pills, `min-h: 44px`, JetBrains Mono 12) + `"Clear filter"` when active |
| 4 | Month groups | Expandable header (`bg-accent-amber`, `"{Month} {Year}"` + `"Spent ₹{amount}"`) + vertical list of `PayRow` (tap → Edit payment) and `Lended` rows (`bg-accent-pink` `"Lended"` pill, tap → LendingDetails) |

States: empty (`"No payments yet."`), filtered empty (`"No payments found."`), active filter. Current app already has all of these except filter chips/`All ▾` (the Stitch spec does not list `All ▾`; `COPY.md` does) and the 2-column pill layout.

Conflicts:

- Current History uses two `Field`s with labels `"From (YYYY-MM-DD)"` and `"To (YYYY-MM-DD)"`; Stitch uses `From`/`To` date pills with mono text.
- `COPY.md` lists `"All ▾"` and `"Not verified ({n})"`; the Stitch spec does not. The 2026-11-18 architecture decision retired the Not verified filter. Do not add it without a decision.
- Month header `bg-accent-amber` and Lended rows `bg-accent-pink` are new surfaces.
- Stitch says `"Export data"` secondary at the header; current app puts it at the bottom.

### 5.7 Settings (`app/(tabs)/settings.tsx`)

Source: §7 + tokens. **No HTML supplied.**

Layout: `TopBar` + scrollable main (`px: 16px`, `pb: 96px`, `gap: 16px`) + `TabBar`.

| # | Card | Exact elements |
|---|---|---|
| 1 | Profile | `48px` monogram circle + name + `"Local profile"` + `"Edit"` button (`min-h: 44px`) |
| 2 | Theme | 3-segment control (`Dark` / `Light` / `Auto`, each `min-h: 44px`) |
| 3 | Monthly limit | Toggle (`48×28px`) + `"Limit alerts always on"` + numeric input (`₹25,000`) + `"Save"` (`bg-primary`) + 3 quick-adjust chips (`+₹2,000`, `+₹5,000`, `-₹1,000`, `min-h: 44px`) |
| 4 | Daily reminder | Toggle + time pills (`21:00`, `22:00`) + `"Quiet 23–07"` pill + lock-screen and backup toggles |
| 5 | Data & backup | `"Last: {date}"` + 3-column action row (`Export`, `Import`, `PDF`, `min-h: 44px`) |

States: limit off (hide input/quick steps/Save); saving feedback (current `ToastAndroid` "Limit saved"); empty last export (`Never`). Current app already has these sections functionally, with different headings and controls.

Conflicts:

- `"Local profile"` is new; current shows the profile name and `"Edit profile"`.
- Theme is three separate `Button`s, not a segmented control.
- `"Monthly limit"` vs current `"Monthly spending limit"`.
- `"Limit alerts always on"` vs the current long sentence.
- `"Daily reminder"` (singular) vs current `"Daily reminders"`.
- `"Quiet 23–07"` vs current dynamic `"No reminders from 11:00 pm to 7:00 am"`.
- `"Data & backup"` vs current `"Your data"`.
- `"Last: {date}"` vs current `"Last export: Never"`.
- `"Export"/"Import"/"PDF"` vs current `"Export data"/"Import data"/"PDF statement"`.
- The Stitch spec omits the notification permission row and the privacy footer (`DESIGN.md` has one).

### 5.8 Verify Pending Grid (`app/pending/verify.tsx` → `PendingGrid`)

Source: §8 + tokens. **No HTML supplied.**

Navigation: opens from Home Pending pod; Back → Home; tap card → PendingCard.

| # | Element | Exact spec |
|---|---|---|
| 1 | Header | Back button (`44×44`, `ArrowLeft`), `"{n} pending receipts"` 16/20, 700, `"Select all"` / `"Deselect all"` (`min-h: 44px`) |
| 2 | Scan card | Progress text `"2 of 4 scanned"`, progress bar, `"Start scanning"` primary (`min-h: 44px`, disabled when 0 unscanned) |
| 3 | Thumbnail grid | 3-column, `gap: 8px`. Each tile: receipt thumbnail (`h: 96px`, `border-2`, `rounded-sm`), numbered selection badge (top-left `20px` circle in selection mode), status chip (`Ready`, `Scanning`, `Not scanned`, `Verified`, `Error`). Long-press enters selection mode |
| 4 | Selection footer | `"Delete selected"` + `"Scan selected"` (`min-h: 44px`) |

States: loading (`"Loading…"`), empty (`"No pending receipts."`), all scanned (`"All screenshots scanned"`), summary (`"No screenshots scanned yet."` / `"{n} screenshot{s} scanned"`), scanning progress, selection mode, disabled while scanning. Current app implements all of these plus date grouping (4-D.9).

Conflicts:

- Stitch puts the numbered badge **top-left**; current app puts it **top-right**. Choose one.
- Stitch tile height `96px`; current uses `width: 31.5%` with `aspectRatio: 1`.
- Stitch count `"{n} pending receipts"` has no singular rule; current `copy.pending.count` handles singular.
- Stitch `"2 of 4 scanned"` is a static count; current shows `"Scanning x/y…"` only while scanning and no static "scanned of total".
- Stitch header has `Select all` always; current shows selection controls only in selection mode.
- Current app groups thumbnails by capture date with a muted date header; the Stitch spec does not mention date groups. Keep or drop? Open question.
- Current app hides `Start scanning` in selection mode; Stitch does not say.

### 5.9 Pending Card (`app/pending/card/[id].tsx` → `PendingCard`)

Source: §9 + tokens. **No HTML supplied.**

Navigation: horizontal swipe pager; Back → VerifyPending.

States: `Unscanned`, `Scanning`, `Error` (`"Scan again"` / `"Enter manually"`), `Scanned`, `Verified` (`"Edit payment"` / `"Remove payment"`).

| # | Element | Exact spec |
|---|---|---|
| 1 | Header | Back (`44px`), pager pill `"1 / 4"`, `"Discard"` (`bg-accent-pink`, `min-h: 44px`) |
| 2 | Receipt preview card | Thumbnail (`64×80px`), `"Scanned"` badge, UPI ref summary |
| 3 | Form card | `Amount` (JetBrains Mono), `Date`, `Payee`, 6 category chips (`Food`, `Travel`, `Groceries`, `Bills`, `Shopping`, `Lending`), previous-borrower chips when `Lending` selected |
| 4 | Primary CTA | `"Verify payment"` (`bg-primary`, `min-h: 48px`, `CheckCircle2` 20) |

Conflicts / gaps:

- The Stitch spec's `"Scanned"` badge conflicts with the current badge label `"Ready"` for the same state. Pick one.
- `"Verify payment"` vs current `"Verify"`.
- `"Enter manually"` vs current `"Enter details manually"`.
- `"1 / 4"` pager pill is new.
- UPI ref summary is new display; `scanResult.upiRef` exists in data but is not shown today.
- Thumbnail `64×80` vs current full-width `280px` image.
- Current app shows `Scanned` only as a badge; the Stitch spec has a preview card.
- Keyboard-safe form is required; current app uses `KeyboardAvoidingView` and a paged `FlatList` with canvas backgrounds (4-B.5d fixes). Preserve.

### 5.10 Lending / Due Details (`app/lending.tsx` → `LendingDetails`)

Source: §10 + tokens. **No HTML supplied.**

| # | Element | Exact spec |
|---|---|---|
| 1 | Header | Back (`44px`), `"Lending / Due"`, active count badge (`"2 active"`) |
| 2 | Total due card | Folder-tabbed: `12px` pink top tab, `"Total due"`, `"₹4,200"` 24 mono, `Handshake` icon badge |
| 3 | Borrower rows | Expandable cards with monogram circle, name, `"Pending ₹X · Returned ₹Y"`, repayment progress bar, expanded per-loan rows (`"₹amount · date"`, `"Pending"` badge, `Repay` / `Edit` / `Delete`, `min-h: 44px`) |

Current app: one Card with title + total, expandable rows with name/pending/returned/progress, per-loan date/amount/pending + Repay/Edit/Delete. No back header, no active count badge, no folder tab, no monogram.

Conflicts:

- `"Pending ₹X · Returned ₹Y"` on one line vs current two lines.
- `"2 active"` count is new; is it number of borrowers or records? Specify.
- Monogram circle is new for lending rows.
- Back header is new (current app relies on the stack header / tab route).

### 5.11 Add / Edit Payment Dialog (`src/ui/PaymentFormDialog.tsx` + `Dialog`)

Source: §11 + **HTML-confirmed** `track_pay_add_edit_payment.html`.

Shared shell: translucent scrim, centred card `max-w: 420px`, `16px` radius, `16px` padding, `4px` shadow, top-right `44px` circular `X`, keyboard-safe `ScrollView`, backdrop/back dismiss.

Exact Add/Edit HTML:

| Part | Exact values |
|---|---|
| Page wrapper | `min-h-[884px] bg-surface-container text-on-surface max-w-md mx-auto px-page-margin py-gutter-xl flex flex-col justify-center` |
| Dialog card | `brutal-shadow bg-surface-container-lowest border-2 border-ink rounded-lg p-gutter-lg flex flex-col gap-gutter-md` (shadow is **4 px** in this file) |
| Header | `flex items-center justify-between`; `h1` `"Add payment"` `headline-md` 20/24 700 -0.2; close `button` `w-11 h-11` (44×44) `rounded-full bg-surface-container-low border-2 border-ink brutal-shadow-sm`; icon `close` at `text-title-md` (20) |
| Amount well | `bg-surface-container-low border-2 border-ink rounded p-gutter-md flex flex-col gap-gutter-xs`; label `Amount` `label-sm` muted; row `gap-gutter-sm`; `₹` `mono-lg`; input `value="3,630"`, `w-full bg-transparent border-0 p-0 mono-lg tabular-nums`, focus `ring-2 ring-primary`; hint `Enter whole rupees` `body-sm` muted |
| To whom | label `label-sm`; row `gap-gutter-sm bg-surface-container-low border-2 border-ink rounded-sm px-gutter-md py-gutter-sm`; `person` icon `title-md` muted; input `body-md`, placeholder `Merchant or person name`, value `Blue Tokai Coffee`, focus ring 2 primary |
| What was this for | label `label-sm`; input full width `bg-surface-container-low border-2 border-ink rounded-sm px-gutter-md py-gutter-sm body-md`, placeholder `Optional note`, value `Beans and cold brew`, focus ring 2 primary |
| Category | label `label-sm`; `flex flex-wrap gap-gutter-xs`; 6 chips: `inline-flex items-center gap-gutter-xs border-2 border-ink rounded-full px-gutter-md py-gutter-xs label-sm`; icon `body-md` (14). Food selected `bg-accent-amber text-on-accent-amber`; Lending selected `bg-accent-pink text-on-accent-pink`; others `bg-surface-container-low text-on-surface`. Icons `restaurant`, `directions_car`, `shopping_basket`, `receipt`, `shopping_bag`, `handshake` |
| Date | label `label-sm`; row `gap-gutter-sm`; input `flex-1 bg-surface-container-low border-2 border-ink rounded-sm px-gutter-md py-gutter-sm mono-md tabular-nums`, value `14 May 2026`, focus ring 2 primary; `Now` button `brutal-btn brutal-shadow-sm bg-surface-container-lowest text-on-surface border-2 border-ink rounded-sm px-gutter-md py-gutter-sm label-lg` |
| Footer | `grid grid-cols-2 gap-gutter-md pt-gutter-sm`; `Cancel` `brutal-btn brutal-shadow-sm bg-surface-container-lowest text-on-surface border-2 border-ink rounded py-gutter-sm label-lg`; `Save` `brutal-btn brutal-shadow-sm bg-primary text-on-primary border-2 border-ink rounded py-gutter-sm label-lg` |
| Pressed | `.brutal-btn:active:not(:disabled)` → `translate(2px,2px)`, `1px 1px 0 #111111` |
| Edit mode | No HTML supplied. Prose says the same fields filled in; current app passes `mode="edit"` and changes Save to `"Save changes"`. The Stitch copy has no `"Delete payment"` in the edit dialog. |

Gaps in the HTML:

- The page wrapper is **not** a real modal/scrim; it is a full-page preview. The RN dialog shell still needs a scrim, max height, keyboard avoidance and backdrop dismiss.
- No disabled/Save-invalid state in the HTML.
- No error state for amount/payee/date.
- No `loading` state.
- The category HTML shows two selected chips (Food + Lending), which is invalid for a single-select form.
- Amount is `3,630` with a comma and `"Enter whole rupees"`, while the current app allows paise (`validateAmount` accepts 2 decimals). Copy and validation conflict.

### 5.12 Other dialogs (`src/ui/Dialog.tsx`, `ExportChoices`, `DataSection`, `LendingDetails`)

From §11 and `DESIGN.md` §2 (the Stitch spec summarizes them; exact HTML not supplied):

| Dialog | Content (Stitch) | Buttons |
|---|---|---|
| Export choices | `Backup file (JSON)` / `Full local ledger for restore`; `Monthly PDF statement` / `{Month} {Year} summary` | Cancel / Continue |
| Record repayment | `Record repayment`, `Amount returned` | Cancel / `Save repayment` |
| Import merge/replace | Warning; merge/replace choices | Cancel / Import |
| Delete confirmation | Delete copy | Cancel / Delete |
| PDF month picker | `{Month} {Year}` choices | Cancel / Create PDF |

Current app has these flows; aria/strings differ (see §6). The Stitch handoff does not describe a delete dialog in detail.

---

## 6. Copy inventory (all strings from `copy_track_pay.md`) with conflict flags

Legend: `SAME` = current app/COPY.md has the identical string; `CHANGED` = same idea, different text; `NEW` = no current string; `RETIRED` = deliberately removed earlier; `APPROVAL` = must be approved before `COPY.md` changes.

Current sources compared: `src/ui/copy.ts` and `COPY.md`.

### 6.1 Splash

| Stitch string | Current | Flag |
|---|---|---|
| `Track Pay` | `copy.appName` | SAME |
| `Scan UPI receipts. Own your spend.` | — (no tagline) | NEW / APPROVAL |
| `Loading ledger…` | — (Splash has no caption) | NEW / APPROVAL |

### 6.2 Onboarding

| Stitch string | Current | Flag |
|---|---|---|
| `Step 1 of 1` | Removed from COPY.md in Step 2.3; `DESIGN.md` has no step label | **RETIRED** — do not restore without approval |
| `Skip for now` | `copy.skipForNow` | SAME |
| `Set up your profile` | — | NEW / APPROVAL |
| `Stored locally on your device. No account needed.` | — | NEW / APPROVAL |
| `Preview` | — | NEW / APPROVAL |
| `Good morning, {name}` | `copy` greeting output; COPY.md `Good morning, {First name}` | CHANGED placeholder / APPROVAL |
| `First name` | `copy.firstName` | SAME |
| `Surname (optional)` | `copy.surname` = `Surname`; COPY.md `Surname` | CHANGED / APPROVAL |
| `Continue` | `copy.continueLabel` | SAME |

### 6.3 Top bar / tab bar

| Stitch string | Current | Flag |
|---|---|---|
| `Track Pay` | `copy.appName` | SAME |
| `Home` | Tab label | SAME |
| `Analytics` | Tab label | SAME |
| `History` | Tab label | SAME |
| `Settings` | Tab label | SAME |

The Stitch top bar has no visible `Profile` label (it is an avatar with `accessibilityLabel="Profile"`). Current app shows the text `Profile`. Keep the label for accessibility.

### 6.4 Home

| Stitch string | Current | Flag |
|---|---|---|
| `Good morning, {name}` | `greeting()` output | SAME pattern |
| `{Month} {Year}` | Current pill shows `{Month}` only | CHANGED |
| `Spend on {Month}` | `copy.spendOn` | SAME |
| `{percent}% used` | COPY.md `24% used` example; no current badge | NEW / CHANGED |
| `of ₹{limit} limit` | Current `Limit ₹15,000` / COPY.md `of ₹15,000` | CHANGED |
| `₹{left} left` / `₹{over} over` | `copy.xLeft` / `copy.overBy` (`₹X left`, `Over by ₹X`) | CHANGED |
| `Excludes lending` | — | NEW / APPROVAL |
| `Analytics glance` | `This month at a glance` | CHANGED |
| `Analytics →` | `Analytics` | CHANGED |
| `Daily avg` | `Daily pace` | CHANGED |
| `Top cat` | — | NEW |
| `Vs {prevMonth}` | `vs last month, same days: …` | CHANGED |
| `{count} pending receipts` | `copy.pending.count(n)` (`1 pending receipt` / `{n} pending receipts`) | SAME wording, singular rule must be kept |
| `See all` | `See all screenshots` | CHANGED |
| `Start scanning` | `copy.pending.startScanning` | SAME |
| `Add screenshot` | `Select receipts from gallery` (button label) / COPY.md `Add from screenshot` | CHANGED |
| `Add manually` | `copy.addManually` | SAME |
| `Pay in any UPI app and share the screenshot here.` | `Pay in any UPI app, then share the success screenshot here.` | CHANGED |
| `Lending / Due` | `copy.lending.title` | SAME |
| `{count} borrowers pending` | Current pod shows `{count} borrowers pending` only if wired; COPY.md has it | SAME |
| `Recent payments` | `Recent Payments` (capital P) | CHANGED case |
| `History →` | `History` | CHANGED |
| `Verified` / `Not verified` | Current `StatusTag` uses `Done`/`Failed`/`Pending`; `notVerified` renders `Not verified` | CONFLICT / APPROVAL |
| `No payments yet. Share a UPI screenshot or add one manually to begin.` | `No payments yet. Share a payment screenshot or add one by hand.` | CHANGED |

### 6.5 Analytics

| Stitch string | Current | Flag |
|---|---|---|
| `Analytics` | Screen title | SAME |
| `Based on payments recorded in {Month} {Year}` | `Based on payments recorded in Track Pay` | CHANGED |
| `Lending / Due` | `copy.lending.title` | SAME |
| `Monthly limit & pace` | — | NEW |
| `Daily avg` | `Daily pace` | CHANGED |
| `Projected` | `Month-end estimate` | CHANGED |
| `Categories` | — | NEW |
| `6-month trend` | — | NEW |
| `Limit ₹{limit}` | `Limit ₹15,000` in COPY.md | SAME pattern |
| `Top payee: {payee}` | — (current TopPayees has no such heading) | NEW |

### 6.6 History

| Stitch string | Current | Flag |
|---|---|---|
| `History` | Screen title | SAME |
| `Export data` | `copy.exportData` | SAME |
| `Search payee, note or category` | Same placeholder/label | SAME |
| `From` / `To` | `From (YYYY-MM-DD)` / `To (YYYY-MM-DD)` | CHANGED |
| `Clear filter` | Same | SAME |
| `{Month} {Year}` | Same | SAME |
| `Spent ₹{amount}` | `Spent ₹X` | SAME pattern |
| `Lended` | `copy.lended` | SAME |
| `No payments yet.` / `No payments found.` | Same | SAME |

`COPY.md` additionally has `All ▾` and `Not verified ({n})`; the Stitch spec does not. The 2026-11-18 decision retired the Not verified filter. Do not add either without a decision.

### 6.7 Settings

| Stitch string | Current | Flag |
|---|---|---|
| `Settings` | Screen has no title (sections only) | NEW |
| `Local profile` | — (name + `Edit profile`) | NEW |
| `Edit` / `Save` / `Cancel` | `Edit profile` / `Save` / `Cancel` | CHANGED (`Edit`) |
| `Theme` (`Dark` / `Light` / `Auto`) | Same | SAME |
| `Monthly limit` | `Monthly spending limit` | CHANGED |
| `Limit alerts always on` | `Limit alerts at 80% and 100% are always on while a limit is set.` | CHANGED |
| `+₹2,000` / `+₹5,000` / `-₹1,000` | Same except current uses `−₹1,000` (minus glyph) | CHANGED glyph |
| `Daily reminder` | `Daily reminders` | CHANGED |
| `Quiet 23–07` | Dynamic `No reminders from 11:00 pm to 7:00 am` | CHANGED |
| `Data & backup` | `Your data` | CHANGED |
| `Last: {date}` | `Last export: Never` | CHANGED |
| `Export` / `Import` / `PDF` | `Export data` / `Import data` / `PDF statement` | CHANGED |

### 6.8 Verify Pending Grid

| Stitch string | Current | Flag |
|---|---|---|
| `{n} pending receipts` | `copy.pending.count(n)` | SAME (keep singular) |
| `Select all` / `Deselect all` | Same | SAME |
| `{scanned} of {total} scanned` | No static equivalent; current has `Scanning x/y…` and `{n} screenshot(s) scanned` | NEW |
| `Start scanning` | Same | SAME |
| `Ready` / `Scanning` / `Not scanned` / `Verified` / `Error` | `copy.pending.badge.*` | SAME |
| `Delete selected` | Same | SAME |
| `Scan selected` | Same | SAME |
| `No pending receipts.` | Same | SAME |

### 6.9 Pending Card

| Stitch string | Current | Flag |
|---|---|---|
| `{index} / {total}` | — | NEW |
| `Discard` | `copy.pending.discard` | SAME |
| `Scanned` | Badge uses `Ready` | CONFLICT / APPROVAL |
| `Amount` / `Date` / `Payee` | Same labels; current Payee is `Payee` (Lending uses `To whom`) | SAME |
| `Category` (`Food`, `Travel`, `Groceries`, `Bills`, `Shopping`, `Lending`) | `CATEGORIES` | SAME |
| `Verify payment` | `copy.pending.verify` = `Verify` | CHANGED |
| `Edit payment` / `Remove payment` | Same | SAME |
| `Scan again` / `Enter manually` | `Scan again` / `Enter details manually` | CHANGED (`Enter manually`) |

### 6.10 Lending / Due Details

| Stitch string | Current | Flag |
|---|---|---|
| `Lending / Due` | `copy.lending.title` | SAME |
| `{count} active` | — | NEW |
| `Total due` | `copy.lending.total` | SAME |
| `Pending ₹{pending} · Returned ₹{returned}` | Two lines `Pending ₹X` / `Returned ₹Y` | CHANGED layout |
| `Repay` / `Edit` / `Delete` | Same | SAME |
| `No lendings yet.` | Same | SAME |

### 6.11 Dialogs

| Stitch string | Current | Flag |
|---|---|---|
| `Add payment` / `Edit payment` | Dialog titles `Add Payment` / `Edit Payment` (capital P) | CHANGED case |
| `Amount` / `Enter whole rupees` | `Amount` / hint `Use at most 2 decimal places` | CHANGED (`Enter whole rupees`) |
| `To whom` / `Merchant or person name` | `To whom` / `Merchant or recipient name` | CHANGED |
| `What was this for` / `Optional note` | `What was this for?` / `e.g. Coffee, groceries, monthly bill` | CHANGED |
| `Category` | Same | SAME |
| `Date` / `Now` | Same | SAME |
| `Cancel` / `Save` | Same | SAME |
| `Export data` | Same | SAME |
| `Backup file (JSON)` / `Full local ledger for restore` | `Backup file` / description `Save all payments as a backup file` | CHANGED / NEW |
| `Monthly PDF statement` / `{Month} {Year} summary` | `Monthly PDF statement` / `Pick a month and save it as a PDF` | CHANGED description |
| `Record repayment` / `Amount returned` / `Save repayment` | Current `Repay` / amount field / `Save` | CHANGED / NEW |

### 6.12 Copy conflicts that need an owner decision (short list)

1. `Step 1 of 1` — retired, do not restore.
2. `Surname (optional)`.
3. `Add screenshot` vs `Select receipts from gallery`.
4. `See all` vs `See all screenshots`.
5. `Analytics glance` vs `This month at a glance`.
6. `Verify payment` vs `Verify`.
7. `Scanned` vs `Ready`.
8. `Enter manually` vs `Enter details manually`.
9. `Analytics` table headings (`Daily avg`, `Top cat`, `Vs {prevMonth}`) vs current `Daily pace` / `Month-end estimate` / `versus last month`.
10. `Surname`, `What was this for` (no `?`), `Merchant or person name`, `Optional note`.
11. `Excludes lending`.
12. `Scan UPI receipts. Own your spend.` and `Loading ledger…`.
13. Settings renames (`Local profile`, `Monthly limit`, `Daily reminder`, `Quiet 23–07`, `Data & backup`, `Last:`, `Export/Import/PDF`).
14. `Record repayment` / `Amount returned` / `Save repayment`.

---

## 7. Assets and icon inventory

### 7.1 Lucide map (`lucide-react-native`, stroke 2)

| App usage | Lucide icon | Size(s) | Screens |
|---|---|---|---|
| Brand mark / receipt scanner | `ScanQrCode` | 20 / 40 | Splash, TopBar |
| Home tab | `Home` | 20 | TabBar |
| Analytics tab | `BarChart3` | 20 | TabBar |
| History tab | `ReceiptText` | 20 / 32 | TabBar, empty states |
| Settings tab | `Settings` | 20 | TabBar |
| Back navigation | `ArrowLeft` | 24 | VerifyPending, PendingCard, LendingDetails |
| Forward / Continue | `ArrowRight` | 20 | Onboarding |
| Close dialog | `X` | 20 | Dialogs, AddPaymentDialog |
| Add screenshot | `Camera` | 20 | Home |
| Add manually / Edit | `Pencil` | 20 | Home, LendingDetails |
| Scan / Verify | `ScanLine` | 20 | Home, VerifyPending |
| Verified check | `CheckCircle2` | 20 | PendingCard |
| Lending / Due | `Handshake` | 20 / 24 | Home, LendingDetails, chips |
| Search | `Search` | 20 | History |
| Export / Download | `Download` | 20 | History, Dialogs |
| PDF statement | `FileText` | 20 | Dialogs |
| Payee / Person | `User` | 20 | AddPaymentDialog |
| Food category | `Utensils` | 16 | AddPaymentDialog, PendingCard |
| Travel category | `Car` | 16 | AddPaymentDialog, PendingCard |
| Groceries category | `ShoppingBasket` | 16 | AddPaymentDialog, PendingCard |
| Bills category | `Receipt` | 16 | AddPaymentDialog, PendingCard |
| Shopping category | `ShoppingBag` | 16 | AddPaymentDialog, PendingCard |
| Expand / collapse | `ChevronDown` | 20 | LendingDetails, Analytics |

### 7.2 Material Symbols → Lucide map for the supplied HTML

| Material Symbols glyph | HTML usage | Lucide |
|---|---|---|
| `close` | Dialog close | `X` |
| `person` | To whom | `User` |
| `restaurant` | Food chip | `Utensils` |
| `directions_car` | Travel chip | `Car` |
| `shopping_basket` | Groceries chip | `ShoppingBasket` |
| `receipt` | Bills chip | `Receipt` |
| `shopping_bag` | Shopping chip | `ShoppingBag` |
| `handshake` | Lending chip | `Handshake` |
| `receipt_long` | Empty state | `ReceiptText` |

### 7.3 Fonts

- Plus Jakarta Sans 500, 600, 700, 800. Fallback `system-ui, sans-serif`.
- JetBrains Mono 500, 600, 700. Fallback `monospace`.
- Current app loads PJS 400/500/600/700 and JBM 500/600/700. Add PJS 800; decide whether to keep 400.
- `display-lg` in the Stitch system is PJS 800, not JetBrains Mono. The current `fontDisplay` token is JBM 700 and is used for display text; this needs a token decision.

### 7.4 Raster / vector

- No external network images; 100% offline.
- Receipt thumbnails load from `FileSystem.documentDirectory` (`pending/{id}.jpg`).
- Empty-state illustrations: `32px` Lucide icon inside a `48px` circular bordered badge (`bg-surface-low border-2 border-border`).
- Splash app mark is a `96×96` card with `ScanQrCode` 40; no image asset is defined in the handoff.

---

## 8. Diff vs the current app (per screen)

"Keep" means behaviour/logic that must not change. "Change" means visual replacement. "New" means a section that does not exist today.

### 8.1 Splash — `src/ui/Splash.tsx`

| Keep | Change | New |
|---|---|---|
| `SplashGate` mount/load flow, `preventAutoHideAsync`/`hideAsync`, indeterminate bar as the "still loading" signal, accessibility label | App name 32/600 → 36/800; 6 px bar → 16 px bordered bar; centre layout | Version badge `v2.4`, 96×96 yellow mark, tagline, `Loading ledger…` caption, green fill |

The current bar animates `width` with `useNativeDriver: false` (2.2 device fix). Do not switch to native driver for width.

### 8.2 Onboarding — `app/onboarding.tsx`

| Keep | Change | New |
|---|---|---|
| `sanitizeName`, `setProfile`, `setOnboarded(true)`, `router.replace('/')`, saving guard, live greeting preview, Skip semantics | Layout gap 16, field style, skip button style, Continue height 48 + arrow | Title/subtitle, step badge (copy retired — needs decision), folder-tabbed preview, avatar circle, `Preview` label |

The avatar initials "AK" must be derived or accepted as a placeholder; hardcoding is wrong for a user whose name differs.

### 8.3 TopBar / TabBar

| Keep | Change | New |
|---|---|---|
| Profile → `/settings`; tab routes, accessibility roles, selected state; bottom inset; edge-swipe | Text-only top bar → icon badge + avatar; text tabs → icon + label; 1 px border → 2 px; active colour → filled pill + shadow | `initials` prop, `ScanQrCode` badge, avatar circle, tab icons |

### 8.4 Home — `app/(tabs)/index.tsx`

| Keep | Change | New |
|---|---|---|
| Real month spend filter (`status === 'success'`, current month), `computeMonthStats`, `paceSummary`, limit reload on focus, gallery intake, `PaymentFormDialog`, `PendingPod`, `LendingPod`, `PayRow` edit, empty state, DevSection (dev only) | Greeting row, SpendCard surfaces, analytics glance text, quick action appearance, recent row appearance | `Excludes lending`, `% used` badge, 16 px progress bar, folder tabs, 4-thumbnail pending strip, `Start scanning` in pod, icon empty state, `Verify` status pill |

The current `SpendCard` has no radial gauge either; the Stitch Home uses a linear bar. Resolve against `DESIGN.md` (which has a radial gauge) before building.

### 8.5 Analytics

| Keep | Change | New |
|---|---|---|
| `paceSummary`, `TrajectoryChart`, `CategoryBars`, `WeekdayBars`, `TopPayees`, `MonthlyTrend`, `MonthCalendar`, limit reload on focus, lending pod | Section order, title/subtitle, cards, bar colours | Limit & Pace card, `Categories`/`6-month trend` headings, month picker `{Month} ▾`, limit line in trend, top-payee summary row |

**Open:** keep or remove `TrajectoryChart` (Stitch does not list it).

### 8.6 History

| Keep | Change | New |
|---|---|---|
| `searchPayments`, `filterPayments`, `groupByMonth`, `groupLendingsByMonth`, month totals from all payments, `MonthGroup`, release/lent row routing, `ExportChoices`, PDF picker | Header, search field, From/To fields → date pills, month header surface, Export button placement | 2-column date pills with mono text, `bg-accent-amber` month header, `bg-accent-pink` Lended row emphasis |

Do not add `All ▾` / `Not verified ({n})` without a decision; both were retired.

### 8.7 Settings

| Keep | Change | New |
|---|---|---|
| `getProfile`/`setProfile`, `ThemeSection` persistence, `getLimit`/`setLimit`, quick steps, `Toggle`, reminder storage/pickers, export/import/PDF actions, `Last export` | Section headings, card layout, toggle appearance, theme buttons → segmented control | `Settings` title, `Local profile`, `Data & backup`, `Last:`, 3-column Export/Import/PDF row |

The current `LimitSection` uses a raw `TextInput` with inline `color`/`fontSize`; the Stitch design would replace it with the standard input well. Keep validation/persistence.

### 8.8 Verify Pending Grid

| Keep | Change | New |
|---|---|---|
| `loadAll`, `groupByCapturedDate`, `startBatch`, `scanIds`, permission request, selection, numbered badges, delete confirmation, sequential delete, empty/loading/all-scanned/summary, date headers | Header layout, tile size, badge position, chip style, progress bar | `2 of 4 scanned` static count, `Select all` placement, 96 px tiles, 2 px tile borders |

Decide whether date groups stay (current 4-D.9) or the Stitch grid wins.

### 8.9 Pending Card

| Keep | Change | New |
|---|---|---|
| `loadAll` paging, `FlatList` horizontal pager, keyboard avoidance, scan/retry, manual entry, verify to payment/lending, duplicate warning, discard, edit/remove, notification on verify, canvas backgrounds (4-B.5d) | Header, preview card, form card, chip style, CTA | Pager pill `1 / 4`, `Scanned` badge, UPI ref summary, `Discard` pink button, `Verify payment` CTA |

`scanned` vs `ready` is a copy decision.

### 8.10 Lending / Due Details

| Keep | Change | New |
|---|---|---|
| `loadLendings`, `groupLendings`, `pendingPaise`, `progressFraction`, repayment validation, edit warning, delete confirmation, focus reload | Card → folder-tabbed total card, row styling, progress bar colour | Back header, `2 active` badge, monogram, pink folder tab, one-line Pending/Returned |

### 8.11 Dialogs / Add-Edit Payment

| Keep | Change | New |
|---|---|---|
| Validation (`validateAmount`, `validatePayee`, `validatePaidAt`), date picker flow, `PaymentFormDialog` save/cancel wiring, `Dialog` backdrop/back/keyboard/scroll behaviour, 44 px targets | Card border 1 → 2, padding 24 → 16, hard shadow, close 36 → 44, field borders 1 → 2, chip borders 1 → 2, title style | 2 px hard shadow, folder-like amount well (already close), 44 close, `Enter whole rupees` hint, `Save` full-width half-grid, `Now` bordered button |

Do not change the paise validation to "whole rupees" unless the owner approves; the current app accepts 2 decimals and COPY.md documents that.

### 8.12 New visual-only surfaces with a logic question

These are in the Stitch design but need more than a style change. Flag them in implementation:

| Surface | Why it is not purely visual |
|---|---|
| Home `Excludes lending` | asserts a totals rule; current lending is already separate, but text must match the math |
| Home `% used` badge | needs `percentUsed` rendering already available in `MonthStats`; safe |
| Home 4-thumbnail strip | current Pod shows up to 5 unscanned; count/empty logic exists |
| Analytics `Limit & Pace` card | current Analytics has no limit card; data is available via `paceSummary`; layout only |
| Analytics `{Month} ▾` picker | current `MonthCalendar` has its own navigation; a new picker changes interaction |
| History `From`/`To` pills | current fields are text inputs; pills could still use the same string state |
| Settings segmented theme | current three buttons; same `setTheme` calls |
| Verify `2 of 4 scanned` | needs a count of scanned/total; data available |
| Pending UPI ref summary | needs `scanResult.upiRef` display; data exists |
| Lending `2 active` | needs a definition (borrowers vs records) |
| TopBar avatar initials | needs a initials source; current TopBar has no profile read |

---

## 9. Open questions (do not answer these yourself)

1. **Missing 20 screen HTMLs.** The readme says 22 canvas screens; only 2 HTML files were supplied. Should the owner export the ZIP (per the readme's `Shift+D` / `Ctrl+Shift+E`) before implementation? Without them, 10 screens are prose-only.
2. **Adopt neo-brutalist style wholesale?** 2 px ink borders, hard offset shadows, yellow primary, beige canvas. This conflicts with the current calm/slate design in `DESIGN.md` / `DESIGN-TOKENS.md`. Approve, reject, or hybrid (layout only, keep current colours)?
3. **Token approval.** Six-plus token conflicts: `canvas`, `card`, `border`, `primary`, `text`, `text-muted`, `positive/caution/negative` and all new accents. Approve the Stitch values, or keep current values and use the Stitch layout?
4. **Light default.** Stitch says Light is the default; the app currently seeds Dark. Change the first-launch default?
5. **Copy approvals.** Every `NEW`/`CHANGED` string in §6, especially the 14-item short list. `COPY.md` cannot change until approved.
6. **`Step 1 of 1`.** Retired in 2.3; the Stitch onboarding brings it back. Restore or omit?
7. **`Surname (optional)`** vs current `Surname`.
8. **`Add screenshot`** vs current `Select receipts from gallery` (and COPY.md `Add from screenshot`).
9. **`See all`** vs `See all screenshots`.
10. **`Analytics glance`** vs `This month at a glance`.
11. **`Verify payment`** vs `Verify`.
12. **`Scanned`** vs `Ready`.
13. **`Enter manually`** vs `Enter details manually`.
14. **`Excludes lending`** — approve the claim and the string.
15. **`Scan UPI receipts. Own your spend.` / `Loading ledger…`** — new splash copy; approve.
16. **`v2.4`** vs `app.json` version `1.0.0`. What is the displayed version source?
17. **`141` type scale** — add Plus Jakarta Sans 800? Keep 400 for legacy? Change `fontBody` from 400 to 500?
18. **`primary` as text.** Yellow `#E8B931` as link/text on light `#ECE8DE` is low contrast. Keep current `primaryText`/`primaryFill` roles or define new ones?
19. **`textSecondary` vs `textMuted` collapse.** Keep two levels or collapse to one?
20. **`caution` as text.** Pale amber `#E8CE82` likely fails 4.5:1 on the beige canvas. Needs a separate `cautionText` or a darker value.
21. **`negative` vs `accent-pink`.** Confirm delete/error uses `error` `#BA1A1A`, lending uses `accent-pink` `#E06C88`.
22. **Status vocabulary.** Stitch `Verified` / `Not verified` / `Lended` vs current `Done` / `Failed` / `Pending` / `Lended` and the retired "Not verified" flow. Which model?
23. **Analytics trajectory chart.** Stitch omits it; current app has it. Keep, remove, or move?
24. **History filter chips.** Stitch does not list `All ▾` / `Not verified ({n})`; COPY.md does; 2026-11-18 retired them. Add, keep retired, or use date pills only?
25. **Verify date groups.** Current 4-D.9 groups by capture date; Stitch grid does not. Keep or drop?
26. **Selection badge position.** Stitch top-left; current top-right.
27. **Home pending pod.** Stitch shows 4 thumbnails and a `Start scanning` button; current shows up to 5 and hides the pod when nothing is unscanned (4-D.11 summary). Which wins?
28. **`Excludes lending` and spend math.** Confirm the Home spend excludes lending (already separate) and that the label is accurate.
29. **Share-intake toast.** Handoff readme open question: show a 1.2 s "Added to pending" toast before returning to the UPI app? Needs a design and copy approval.
30. **Dev panel.** Handoff readme open question: compact debug drawer on Home in `__DEV__`? Current DevSection exists; is it kept?
31. **Dark/Light Auto behaviour.** Follow `Appearance.getColorScheme()` immediately without restart? Current app already follows OS at render time.
32. **Reduce motion.** No Stitch design; current app has no reduce-motion handling. Add, or keep deferred?
33. **Dialogs.** Stitch `4px` shadow vs token `3px`; Add/Edit HTML `4px`; states gallery `3px`. Pick one.
34. **Category HTML shows two selected chips.** Confirm single-select and the selected colour rules (amber for Food, pink for Lending, what for the other four?).
35. **`Enter whole rupees`** vs current paise validation and COPY.md "Use at most 2 decimal places".
36. **`What was this for`** (no `?`) vs current `What was this for?`.
37. **`Merchant or person name`** vs current `Merchant or recipient name`.
38. **`Quiet 23–07`** vs current dynamic 12-hour description.
39. **`2 active`** definition: borrowers or records.
40. **`Local profile`** — is the profile name always shown, or only "Local profile"?
41. **Privacy footer** in Settings is in `DESIGN.md` but not in the Stitch spec. Keep?

---

## 10. Implementation notes (for the ST steps; no code changed in this step)

### 10.1 Visual-only files

These may change in later visual steps without touching behaviour:

- `src/ui/theme.ts` — tokens (needs approval first).
- `src/ui/types.ts` — token name union.
- `src/ui/Text.tsx`, `Button.tsx`, `Card.tsx`, `Chip.tsx`, `Field.tsx`, `AmountField.tsx`, `Toggle.tsx`, `PayRow.tsx`, `StatusTag.tsx`, `Screen.tsx`, `TopBar.tsx`, `TabBar.tsx`, `Dialog.tsx`, `Splash.tsx`, `SpendCard.tsx`, `PaymentFormDialog.tsx`, `Banner.tsx`, `MetricText.tsx`, `Money.tsx`.
- Screen style/layout code in `app/**` and feature components: `app/(tabs)/*.tsx`, `app/onboarding.tsx`, `src/features/pending/*`, `src/features/lending/*`, `src/features/history/*`, `src/features/settings/*`, `src/features/analytics/*`.
- Fonts in `app/_layout.tsx` (adding PJS 800 is a config change; the package is already installed).
- `app.json` only if a splash/icon/version change is approved.

### 10.2 Logic that must not change

- `src/domain/**` — amounts, stats, pace, analytics, receipt parsing, lending math, validation.
- `src/data/**` — payments, pending items, settings, lending stores.
- Notification scheduling and handlers (`src/notifications/**`, `app/_layout.tsx` handlers).
- `ShareIntentWatcher` and `app/share-receipt.tsx` intake behaviour.
- OCR pipeline (`src/ocr/**`, `src/domain/receipt/**`).
- Navigation routes and redirects, onboarding save flow, verify-to-payment/lending flow, selection/scan/delete flow, export/import/PDF flow.
- Accessibility labels/roles/targets; the 44 px rule stays.

### 10.3 Rules for the ST implementation steps

1. **Tokens before screens.** Do not put hex values in screens; extend `theme.ts` and `types.ts` first.
2. **Both themes every step.** Light and Dark must be checked; the handoff supplies no dark HTML.
3. **Copy does not change without approval.** Use `copy.ts`; never inline new strings.
4. **One component at a time.** Build the component in a gallery (or the existing dev primitives screen) before using it.
5. **Measure contrast.** Yellow `#E8B931` on beige, pale amber `#E8CE82` as text, and white on accent fills need measurement before approval.
6. **44 px targets and 130% font scale** are part of done.
7. **Reduce motion** remains an open design gap; do not claim it is handled.
8. **No dependency changes** without approval. The fonts and `lucide-react-native` are already installed; a custom toggle or animation may need none.
9. **No logic change in a visual step.** If a screen needs a new count/filter/behaviour, stop and add a project step.
10. **Device check on a real phone** for every step; screenshots in both themes.

### 10.4 Suggested implementation order (used for the ST steps)

1. ST1 — token/type/icon baseline + both themes (approval first).
2. ST2 — shared shell: TopBar, TabBar, Dialog, Screen, primitives.
3. ST3 — Splash + Onboarding.
4. ST4 — Home.
5. ST5 — Analytics.
6. ST6 — History.
7. ST7 — Settings.
8. ST8 — Verify Pending Grid.
9. ST9 — Pending Card.
10. ST10 — Lending / Due Details.
11. ST11 — Add/Edit Payment + other dialogs + UI states gallery.
12. ST-review — both themes, 130% font, contrast/accessibility, screenshots.

The exact grouping is recorded in `BUILD-TODO.md` as ST1–ST-review.

---

## 11. Ingestion checklist

- [x] All 8 handoff files read in full.
- [x] Every token value copied into §2 and mapped in §3.
- [x] Every conflict recorded; nothing adopted silently.
- [x] All 11 screens + shell + dialogs specified from the prose.
- [x] Exact HTML values extracted for Add/Edit Payment and the UI States Gallery.
- [x] Missing 20 screen HTMLs recorded; no screens invented.
- [x] Copy inventory grouped by screen with flags.
- [x] Lucide map recorded.
- [x] Diff vs current app recorded per screen.
- [x] Open questions listed.
- [x] No source, copy, dependency, permission or config change.
- [x] No commit, no `[x]`, no implementation.

**Next step:** owner review of this file and the ST steps; then ST1 only after token/copy approval.

---

## v2 handoff (2027-01-01 — owner-approved)

> **Status: owner-approved ingestion record (2027-01-01).** Appended below v1. Sections 1–11 above are v1 history and are not rewritten. Where v2 differs from v1, the difference is listed in v2.4 and the v1 text stays as written.
>
> **Ingestion is not adoption.** Only the items named in v2.3 are approved. Every other v2 item is recorded as spec only and needs its own owner approval before a B-v2.x step builds it.
>
> No source, `src/ui/theme.ts`, `src/ui/copy.ts`, route or dependency was changed to create this section. Raw files stay outside the repo in `../design-update/`, as in v1.

### v2.1 Source and completeness

**Source path:** `../design-update/v2_handoff_*.md` (from the repo root, that is `v-3/design-update/`, outside the repo). Not copied into the repo.

**Completeness note.** **6 markdown files were supplied.** The v2 design spec names **23 `track_pay_*.html` files** by name (Dark and Light pairs for Home, Pending grid, Pending card, Add payment steps 1 and 2, Add lending, Lending / Due, Lending History, Record repayment card and full screen, History multi-select, plus the states sheet). The owner's reference count is about 25. The spec also refers to `CHANGES-vs-2026-12-14.md`. **None of these were supplied.** Therefore:

- v2 is **markdown-only**.
- There are **no Tailwind HTML-confirmed values** for any v2 screen.
- Every v2 value in this section is prose from the spec or a token from `v2_handoff_tokens.md`. Nothing was fabricated to fill the gap.

Files read in full:

| # | File | Lines | Role | Read |
|---|---|---|---|---|
| 1 | `v2_handoff_assets.md` | 28 | Lucide icon map (v2), offline and raster rules | Full |
| 2 | `v2_handoff_components.md` | 73 | TabBar (5 items), AmountKeypad, QuickAddToast, BorrowerPod, RepaymentEntryPod, ActivityLogRow, MultiSelectFooterPod, PastBorrowerChipStrip | Full |
| 3 | `v2_handoff_copy.md` | 79 | Verbatim copy by screen, with REMOVED and CHANGED flags | Full |
| 4 | `v2_handoff_design_spec.md` | 142 | Screen-by-screen spec (Home, Pending grid and card, Add payment, Add lending, Lending, Record repayment, History multi-select, states) | Full |
| 5 | `v2_handoff_responsive_spec.md` | 107 | 360 / 390 / 412 px, 100 % and 130 % font scale, four clipping fixes, reduce motion, font-load gate, QA matrix | Full |
| 6 | `v2_handoff_tokens.md` | 74 | Colour (Dark and Light), type, spacing, radii, elevation | Full |

Not supplied (recorded, not invented): the 23 named `track_pay_*.html` files, the owner's ~25 count, and `CHANGES-vs-2026-12-14.md`.

### v2.2 Screen coverage

| Screen | v2 design spec | v2 copy | v2 responsive | HTML | Status |
|---|---|---|---|---|---|
| Home | §1 | §1 | §3 | No | Prose only |
| See all screenshots (Pending grid) | §2 | §2 | §3 | No | Prose only |
| Pending screenshot card | §3 | §3 | §3 | No | Prose only |
| Add payment step 1 (calculator) | §4 | §4 | §3 | No | Prose only |
| Add payment step 2 (details) | §4 | §4 | §3 | No | Prose only |
| Add lending | §5 | §4 | §3 | No | Prose only |
| Lending / Due | §6 | §5 | §3 | No | Prose only |
| Lending History | §6 | §6 | §3 | No | Prose only |
| Record repayment (card and full screen) | §7 | §7 | §3 | No | Prose only |
| History multi-select | §8 | §8 | §3 | No | Prose only |
| States and edge cases | §9 | — | §6 | No | Prose only |
| Settings | — | — | §2 fix 4, §3 | No | Responsive note only, no screen spec |
| Splash | — | — | §4, §5 | No | Responsive note only, no screen spec |
| Onboarding | — | — | — | No | **Not covered by v2** |
| Analytics | — (TabBar item only) | — | — | No | **Not covered by v2** |
| TopBar | — (Home header only, §1) | — | — | No | Home header only |

### v2.3 Owner approvals (2027-01-01, locked)

| Ref | Approval | What it means |
|---|---|---|
| (a) | Adopt the v2 Dark palette (Obsidian). | Dark colour tokens change to the v2 values in v2.4.1. Light is unchanged. Built in a later B-v2.x step. |
| (b) | Adopt the 5-tab TabBar with centre Add. | TabBar becomes Home, History, Add (centre primary action), Lending, Analytics (v2 components §1). Settings is not a TabBar item. Where Settings is reached from is open, see C2. |
| (c) | Approve all v2 copy differences. | Recorded in `COPY.md` as dated replacements and additions (2027-01-01), including `what for ?`, `Add a note...`, `Apply`, `TOTAL DUE`, `Saved ₹{amount}`, `Undo`, `Add another payment?`. Placeholder conflict in C5 is not resolved. |
| (d) | PendingCard `Enter manually` opens Add Payment Step 1. | The card's primary CTA opens the calculator (v2 design spec §3). After saving, it returns to the next pending item. |
| (e) | Implement the v2 responsive spec remaining items: font-load gate, reduce motion, no-op-at-100 % fixes. | See v2.4.5 for what is already built and what is still open. |
| (f) | Ingest the six `.md` files now without waiting for the HTML. | This section. v2 is markdown-only (v2.1). |

These approvals cover scope only. Each implementation is a later B-v2.x step that the owner approves separately.

### v2.4 NEW / CHANGED / REMOVED

"Approved" shows which owner approval covers the item. `Spec only` means it needs its own approval before it is built.

#### v2.4.1 Colour: Dark palette (Obsidian), approved (a)

| Token | v1 Dark (§2.2) | v2 Dark | Flag | Approved |
|---|---|---|---|---|
| `canvas` | `#121215` | `#333533` | CHANGED | Yes (a) |
| `card` | `#1C1C21` | `#262826` | CHANGED | Yes (a) |
| `surface-low` | `#24242B` | `#2D302D` | CHANGED | Yes (a) |
| `surface-mid` | `#2C2C35` | `#3B3E3B` | CHANGED (v2 role: modal scrim / focused container; v1 role: focused input) | Yes (a) |
| `surface-high` | `#363642` | `#454845` | CHANGED | Yes (a) |
| `text` | `#F5F3EE` | `#F5F3EE` | SAME | Yes (a) |
| `text-muted` | `#A8A49B` | `#A8A49B` | SAME | Yes (a) |
| `border` | `#454552` | `#7B7E7B` | CHANGED (v2 note: adjusted for contrast against `#333533`) | Yes (a) |
| `divider` | `#2E2E38` (HTML only in v1) | `#494B49` | CHANGED (now a token) | Yes (a) |
| `shadow` | `#000000` | `#000000` | SAME | Yes (a) |

Accents are the same as v1 §2.3: primary `#E8B931`, accent-green `#4BAE6F`, accent-cyan `#5CA4C9`, accent-pink `#E06C88`, accent-purple `#8D86C9`, accent-amber `#E8CE82`, error `#BA1A1A` (on-colours `#111111` and `#FFFFFF`). Light values are the same as v1 §2.1 (`#ECE8DE` canvas, `#F7F5EF` card, and so on). v2 says pastel colours from reference mockups are excluded.

#### v2.4.2 Type, spacing, elevation, icon sizes

| Item | v2 | Compared with v1 | Approved |
|---|---|---|---|
| Type scale sizes and weights | As v1 §2.5 | SAME | Spec only |
| `display-lg` family | "Plus Jakarta Sans / JetBrains Mono" in the token table | **CONFLICT** with v1 (Plus Jakarta Sans, 800). See C7. | Spec only |
| Spacing | As v1 §2.6 | SAME | Spec only |
| Radii | `sm` 8, `DEFAULT` 12, `lg` 16, `full` 9999 | v2 omits `xl` 20 | Spec only |
| Elevation | 2 px border, `3px 3px 0px` (or `2px` for small), pressed `translate(2px, 2px)` with `1px` shadow, 80 ms ease-out | SAME as v1 §2.6; the v1 HTML 4 px discrepancy is not in v2 | Spec only |
| Motion | No motion table in the v2 token sheet | v1 §2.6 values stand | Spec only |
| Icon sizes | 16 / 20 / 24 / 32–40 | SAME | Spec only |

#### v2.4.3 Components

| Component | v2 | v1 equivalent | Flag | Approved |
|---|---|---|---|---|
| TabBar | Floating bottom bar, 16 px horizontal margin, 12 px bottom inset. Five items: Home, History, **Add** (centre primary pill), Lending, Analytics. Active = primary pill with `#111111` icon and label. | Fixed bottom bar, four tabs (Home, Analytics, History, Settings) | CHANGED | Yes (b) |
| AmountKeypad | Centred mono display (40–48 px) on canvas, no card. Expression line and `= ₹{result}` pill. 4 columns, 8 px gap, keys ≥52 px. Digits on `card`, operators on `surface-low`. Confirm pill `add` or `Apply`. | None | NEW | Spec only |
| QuickAddToast | Floating pill above bottom controls. Saved variant: green dot, `Saved ₹{amount}`, `Undo`. Locked variant: amber icon, `Lending mode cannot be changed here`. | Toast without action | CHANGED | Spec only (copy in (c)) |
| BorrowerPod | Card, 2 px border, 16 px radius. Avatar, name, `₹{due} due` pink pill, 10 px progress bar. Whole pod tappable to Lending History. | Expandable borrower rows | CHANGED | Spec only |
| RepaymentEntryPod | Card (or `surface-low` when settled). `₹{amount}`, meta `{date} · Pending ₹{pending}` or `Settled`. Right: `Mark paid` pill (≥44 px) or `Settled` badge with check. | Entries with Repay / Edit / Delete | NEW | Spec only |
| ActivityLogRow | Icon badge (ArrowUpRight for LENT, ArrowDownLeft for RETURNED), title or note, date. Right: `₹{amount}` and status pill (Settled green, Pending amber, Repaid cyan). | None | NEW | Spec only |
| MultiSelectFooterPod | Floating pod. `{n} selected` plus optional Select all / Deselect all. Two equal buttons: `Cancel selection` (`surface-low`) and `Delete selected` (`error`). | Footer pod with numbered order badges (A 6.6) | CHANGED | Spec only |
| PastBorrowerChipStrip | Horizontal scroll row of `rounded-full` chips, `surface-low` or primary when selected, 2 px border, 44 px hit area. | None | NEW | Spec only |

#### v2.4.4 Screens

| Screen | v2 change | Approved |
|---|---|---|
| Home | Header: app mark, `Track Pay`, Settings icon button 44×44. Month spend hero card (folder tab `accent-amber` or `primary`): `SPENT IN {MONTH}`, mono display amount, and two pills `+₹{received}` (green) and `-₹{spent}` (error). Pending pod: amber tab, count badge, thumbnail strip (56×72), full-width `See all screenshots` button. No scan controls. Recent transactions: category icon, payee or note, timestamp, signed mono amount. Does not list the analytics glance; see C3. | Spec only (Home structure is also in (b) and (c)) |
| See all screenshots (Pending grid) | Back, `See all screenshots`, count pill. 3-column grid, 8 px gap. Long-press selects; header `{n} selected` and Select all / Deselect all; footer pod `Cancel selection` / `Delete selected`. No scan bars, status badges or `Start scanning`. | Spec only |
| Pending card | Header: back, `{index} / {total}` pager with chevron steppers (≥44 px). Full-aspect preview in a 2 px frame. Footer: `Discard` (outline) and `Enter manually` (primary, ≥48 px) which opens Add Payment Step 1. No OCR fields, confidence badges or `Scan`. | `Enter manually` → Yes (d). Rest: spec only |
| Add payment step 1 (calculator) | X close (44 px), title `Add payment` (or `+ Add paid amount`). Amount with no pod. Expression and result pill. Keypad `+ − × ÷`, digits, `.`, `0`, `⌫`, `C`. Primary `add` pill (≥48 px). | Spec only |
| Add payment step 2 (details) | Back to step 1, title with compact `₹{amount}` badge, X. Direction toggle `Received` (green) and `Spend` (error). To whom, note input, category chips (`Food`, `Travel`, `Groceries`, `Bills`) plus fixed `Lunch`, `cab`, `split` and a `+` custom chip. `lending` switch row. Date and time pill (`27 Dec 2026 · 08:15 PM`). Action row: `Add another`, `Cancel`, `Save`. | Copy: Yes (c). Layout: spec only |
| Add lending | Title `Add lending`, `₹{amount}` badge, X. Spend and lending locked, with toast `Lending mode cannot be changed here`. Borrower mandatory (`Borrower is required`). Past-borrower chips. Prefilled and locked when opened from Lending History. | Copy: Yes (c). Layout: spec only |
| Lending / Due | Total card with pink tab: `TOTAL DUE`, `₹{total}` display, `{n} active` pill, square `+` (44 px) for Add lending. Borrower pods with avatar initial, name, `₹{due} due`, progress bar. Tap opens Lending History. Edit and Delete move off this screen. | Copy: Yes (c). Layout: spec only |
| Lending History | Back, borrower name and avatar, `Since {date} · {n} entries`, `+` Add lending. Summary strip `LENT` / `RETURNED` / `PENDING`. Actions `Record repayment` (primary), `Edit`, `Delete` (error outline). Activity log with `Settled`, `Pending`, `Repaid` badges. | Copy: Yes (c). Layout: spec only |
| Record repayment (card) | Floating card over a scrim. Header `Record repayment` and `{borrower} · ₹{total} due`; expand (`Maximize2`) and X. Oldest-first pods with `Mark paid`. Footer `+ Add paid amount` and `Cancel`. | Copy: Yes (c). Layout: spec only |
| Record repayment (full screen) | Back and collapse. Summary card (accent-cyan tab): `{n}% repaid · ₹{repaid} of ₹{total}` and `₹{pending} due`. `Entries` and `{n} unpaid`. Fixed bottom `+ Add paid amount` and `Cancel`. FIFO across oldest unpaid entries. | Copy: Yes (c). Layout: spec only |
| History multi-select | Long-press a row. Leading 24 px checkbox (primary fill when checked). Footer pod with `{n} selected` and `Cancel selection` / `Delete selected`. | Spec only. Conflicts with A 6.6 numbered badges; see C8. |
| Settings | No screen spec. Responsive note for the quick-step buttons only. | Spec only |
| Splash | No screen spec. Responsive note for reduce motion and the font-load gate only. | (e) for the responsive items |
| Onboarding | No v2 spec. | Not covered |
| Analytics | No v2 spec. | Not covered |

#### v2.4.5 Responsive and accessibility, approved (e)

| Item | v2 rule | Status in the repo (not re-verified in this step) |
|---|---|---|
| Zero change at 100 % / 390 px | Responsive rules must be no-ops at 100 % (responsive §1). | Rule to keep for all B-v2.x work. |
| Four 130 % clipping fixes (responsive §2) | Pending grid header (`Select all`), History month header (`Spent ₹X`), Home tile (`Transport`), Settings quick-step buttons. | Built in A 9.9. Owner approved the A 9.9 batch on 2026-12-28. Device status per that approval. |
| Per-screen flex classes (responsive §3) | Wrap and shrink rules for each screen, at 360 px and 130 %. | A 9.5 applied these; A 9.8 rolled them back. Not in the repo now. To be re-applied only under the no-op-at-100 % rule in B-v2.x. |
| Reduce motion (responsive §4) | Dialogs and pop-ups skip spring or slide (0 ms swap or 80 ms linear fade). Splash skips logo bounce. | **Open.** `src/ui/Splash.tsx` still loops `Animated.loop` and does not check the OS setting (BUILD-TODO 9.2 known gap). |
| Font-load gate (responsive §5) | Hold the splash until Plus Jakarta Sans and JetBrains Mono load, then hide it. | **Open.** A 9.9 left the `useFonts` cold-start race in `app/_layout.tsx` untouched. |
| QA matrix (responsive §6) | 360 / 390 / 412 px × 100 % / 130 % × Dark / Light, plus keyboard open. | Device QA needed in B-v2.x. Not run in this step. |

#### v2.4.6 Icons (assets §1 and components §9)

- **REMOVED:** `ScanLine` (`document_scanner`). OCR is removed from Home, Verify and the pending card. A 10.1 already removed OCR from the code (2026-12-27), so this is consistent.
- **NEW uses:** `Plus`, `ArrowDownLeft`, `ArrowUpRight`, `Pencil`, `Trash2`, `Banknote`, `Delete` (backspace), `Maximize2`, `Minimize2`, `Clock`, `HandCoins`, `Check`, `Calendar`, `ChevronLeft`, `ChevronRight`, `ChevronDown`, `Camera`.
- **TabBar icons:** Home `Home`, Analytics `BarChart3`, Lending `HandCoins`, Add `Plus`, History `Clock` (components §1) or `ReceiptText` (assets §1). See C6.

#### v2.4.7 Copy

Approved copy differences (owner (c)) are in `COPY.md`, under the Home, Pending receipts, Lending, History, Toasts sections and a new v2 subsection at the end of the file. Each change is a dated replacement. No existing entry was reworded.

#### v2.4.8 Removed in v2

- OCR copy and states on Home, the pending grid and the pending card: `Start scanning`, `{scanned} of {total} scanned`, `Scan selected`, `Scan again`, `Re-scan`, `Ready`, `Scanning`, `Not scanned`, `Error`, `Detected`, `SCANNED` badge, scan progress bars.
- `Verify payment` as the pending card CTA (replaced by `Enter manually`).
- `Edit` and `Delete` on Lending / Due (moved to Lending History).
- The `Paid` button label on unpaid entries (replaced by `Mark paid`).
- Settings as a TabBar item (v2 TabBar has five items and no Settings; see C2).

v1 text for these items stays in place. Nothing is deleted from the history.

### v2.5 Conflicts — resolved by owner (2027-01-01)

| # | Decision |
|---|---|
| C1 | **Auto** first-launch default (follow Android system theme); overrides v1 Light default. |
| C2 | **Both** Settings entry points: v2 Home header Settings icon + existing TopBar profile button. |
| C3 | **Follow v2 spec** for Home: hero card, pending pod, recent transactions only. Analytics glance, quick actions and Lending pod are removed from Home — owner-approved override of locked D18 Home structure. |
| C4 | **Keep the app's five categories** (Food, Shopping, Bills, Transport, Other); v2's four are not adopted. |
| C5 | **One field** in Add Payment Step 2: label `what for ?` with placeholder `Lunch, cab, split...`; no separate `Add a note...` field. |
| C6 | History tab icon = **`ReceiptText`** (from the v2 assets table). |
| C7 | `display-lg` family = Plus Jakarta Sans (v1) unless v2 HTML says otherwise. |
| C8 | Multi-select marker = **v2 24 px leading checkbox**, replacing A 6.6's numbered order badge. |
| C9 | No `CHANGES-vs-2026-12-14.md` supplied; v2.4 states the v2 CHANGED list explicitly and owner confirms that list. |
| C10 | Keep v1 ST3 (Splash/Onboarding), ST5 (Analytics) and ST7 (Settings) for screens with no v2 spec until HTML arrives. |
| C11 | Ask before displaying any singular form of `{n} pending screenshots`; no invented singular copy. |

The table below preserves the original conflict options and proposed defaults as history.

| # | Conflict | Options | Proposed default |
|---|---|---|---|
| C1 | **Default theme.** v2 tokens and spec say Dark (Obsidian) is the default. v1 §9 Q4 and the 2026-12-14 approval say Light is the first-launch default. Approval (a) covers the Dark palette only. | (i) keep Light, (ii) Dark (v2), (iii) Auto | (i) Keep Light until you decide. |
| C2 | **Settings entry point.** v2 TabBar has no Settings. The v2 Home header has a Settings icon button (spec §1). v1 uses the TopBar profile button. | (i) Home header icon only, (ii) TopBar profile only, (iii) both | (iii) Both, until B-v2.x decides. |
| C3 | **Home sections.** Spec §1 lists the hero card, pending pod and recent transactions. Copy §1 also lists `Add screenshot` / `Add manually`, `Lending / Due` and `{count} borrowers pending`, and `Recent payments`. The spec does not list the analytics glance, the quick actions or the Lending pod. | (i) Follow the spec, (ii) follow the copy, (iii) keep v1 Home sections | (iii) Keep v1 sections, add only what you name. |
| C4 | **Category set.** v2 copy lists `Food`, `Travel`, `Groceries`, `Bills`, plus `Lunch`, `cab`, `split` quick chips. The 2026-12-20 locked decision keeps the app's five categories (`Food`, `Shopping`, `Bills`, `Transport`, `Other`). | (i) Keep the five, (ii) v2 four, (iii) both | (i) Keep the five, until you decide. |
| C5 | **Note placeholder.** Copy §4 puts `Lunch, cab, split...` on `what for ?`. Design spec §4 puts `Add a note...` on a separate Note input. Both are approved under (c). It is not clear whether there is one field or two. | (i) One field with copy §4 label and placeholder, (ii) two fields | (i) One field. |
| C6 | **History tab icon.** Assets §1 says `ReceiptText`. Components §1 and §9 say `Clock`. | (i) `Clock`, (ii) `ReceiptText` | (i) `Clock` (the later, component-level source). |
| C7 | **`display-lg` family.** v2 token table says Plus Jakarta Sans / JetBrains Mono. v1 §2.5 says Plus Jakarta Sans 800. | (i) Plus Jakarta Sans, (ii) JetBrains Mono | (i) Plus Jakarta Sans (v1). |
| C8 | **Multi-select marker.** v2 spec §8 uses a leading 24 px checkbox. A 6.6 (approved) uses a numbered order badge. The v2 change is not in (a)–(f). | (i) Keep the numbered badge, (ii) checkbox | (i) Keep the badge until you approve the checkbox. |
| C9 | **Missing change list.** The responsive spec says any change that alters the 100 % / 390 px look must be listed in `CHANGES-vs-2026-12-14.md`. That file was not supplied, so the list of v2 CHANGED items cannot be checked against it. | (i) You supply the file, (ii) you confirm the list in v2.4 is complete | (ii) Confirm. |
| C10 | **Screens with no v2 spec.** Onboarding, Analytics, Splash (visual) and Settings have no v2 screen spec. | (i) Keep v1 ST3, ST5 and ST7 for these, (ii) wait for the HTML | (i) Keep v1 until the HTML arrives. |
| C11 | **Singular forms.** v2 gives `{n} pending screenshots` but no singular form. | (i) Ask for the singular, (ii) reuse `1 pending screenshot` | (i) Ask before any singular is shown. |

### v2.6 v1 history, ST5–ST11 and open questions

- v1 sections 1–11, the v1 ST rows and the v1 decisions stay as written. Nothing is deleted.
- **ST5–ST11 and ST-review stay `[~]`.** They will be superseded or updated by B-v2.x and by A 10.7 once those are built. This step does not mark them `[x]` or `[-]`.
- The owner approvals in v2.3 are not treated as answers to the v1 open questions in §9 unless stated here. Question 3 is partly answered for the Dark palette only. Question 4 (default theme) is open as C1.
