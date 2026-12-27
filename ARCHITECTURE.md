# Architecture

How Track Pay is built. Read `GUARDRAILS.md` first: it limits everything below. Track Pay records payments the user shares as screenshots or types in. It never starts a payment.

## 1. Goals

1. The local database is the single source of truth. Screens, notifications and reminders all read from it.
2. Everything works offline and stays on the phone. No account, server, analytics or ads. The INTERNET permission is stripped.
3. Money is never wrong: integer paise, estimates labelled as estimates, and every value entered from a stored screenshot can be verified and edited.
4. Notification buttons work while the app is closed.
5. Screenshots stay on the phone in `documentDirectory/pending/` until the user verifies (links the payment) or discards them; they are never uploaded and are deleted when the payment or pending row is removed. There is no OCR or automatic reading.
6. One design system (`DESIGN-BUILD-PLAN.md`) drives every colour, size and shape through tokens, in Dark and Light, applied after the app works.

## 2. Stack

| Area | Choice |
|---|---|
| App | React Native, Expo SDK 54, TypeScript (strict), Android only, development build |
| Routing | Expo Router (file based) |
| State | Zustand stores that read the repositories, plus the small React contexts already built |
| Storage | `expo-sqlite` for payments (from Step 4-C.1; AsyncStorage until then). AsyncStorage key-value for settings, profile and the stored-screenshot index. Screenshot image files under `documentDirectory/pending/` until verified or discarded |
| Notifications | `react-native-notify-kit` 10.8.1 (chosen in Step 0.3) with action buttons that work with the app closed |
| Screenshots | Stored on the phone; no OCR or automatic reading. The user enters every field manually while viewing the stored image |
| Share target | `expo-share-intent` with local config plugin `plugins/withShareIntentAttributes.js` (see §10; `app/+native-intent.ts` was deleted in 4-B.1) |
| Gallery picking | `expo-document-picker` (images, multi-select). No permission needed. Uses the same pending-queue intake as shares (4-D.2) |
| Graphics | react-native-svg for charts; expo-linear-gradient and optional expo-blur arrive in the design plan |
| Icons | None in the project plan; lucide-react-native in the design plan |
| Fonts | System font in the project plan; Plus Jakarta Sans and JetBrains Mono in the design plan |
| PDF and files | expo-print, expo-sharing, expo-document-picker, expo-file-system |
| Tests | Jest for domain logic, manual device checks from `EVALS.md` |

Removed on 2026-10-25: `expo-camera` and the Kotlin module `modules/upi-launcher`. Not used: Tailwind, NativeWind, any web view, any network library.

## 3. Layers and folders

```
UI (app, src/features, src/ui)
  -> Stores (src/stores)
    -> Domain (src/domain)   pure TypeScript, no React, no platform imports
      -> Data (src/data)     repositories over SQLite and the key-value store
Platform: src/notifications, src/native, plugins
```

- `app/`: routes (Expo Router reads the root `app/` folder). Tabs (Home, Analytics, History, Settings), the share-receipt intake page, the pending-verify grid and card pages, popups, splash and onboarding.
- `src/ui`: design system: tokens (`theme.ts`), `ThemeProvider`, `Text`, components, dialog host, screen shell, tab bar, top bar.
- `src/features/<name>`: feature-specific components (home, analytics, history, settings, payments, onboarding, **pending** — pod, grid, card).
- `src/domain`: payment lifecycle, money, dates, analytics maths, notification planner, backup, statement, notification text. Unit tested.
- `src/data`: the only code that touches storage. Numbered migrations.
- `src/notifications`, `src/native`: everything platform specific (notification library), kept small and free of business rules.
- `scripts/check-guardrails.js`: fails the build on forbidden code (network, SMS, payment initiation, silent changes).

Rule: UI never touches storage; domain never imports React or platform code.

## 4. Separating function from design

The app is built in two plans (`README.md`). To make that possible:

1. **UI contract.** Screens use only primitives from `src/ui` and colours from `useTheme()` by semantic name. No hex values, font names or style numbers in screens. Money is always rendered through one `Money` component.
2. **Logic stays out of styling.** Logic lives in `src/domain`, hooks and stores. Screens read data and call actions.
3. **Tokens.** `src/ui/theme.ts` holds the semantic tokens for two themes. In the project plan the values are plain; the design plan fills in the Obsidian (dark) and Alabaster (light) values from `DESIGN-TOKENS.md`.
4. **Design plan scope.** It changes only `src/ui/**`, `theme.ts`, assets, fonts, and layout or style code in screens, never `src/domain`, `src/data`, `src/stores` or notification scheduling.
5. **Visual rules.** Shapes, type, elevation, motion and components are defined in `DESIGN-BUILD-PLAN.md` Part A. Blur is optional with a solid fallback. Motion is off when reduce-motion is on.

## 5. Data model

**payments** (SQLite from Step 4-C.1): `id`, `amountPaise` (integer), `payeeName`, `payeeVpa` (nullable), `label` (note, nullable), `category` (Food, Shopping, Bills, Transport, Other), `status` (`success` for every new payment; `pending` and `failed` exist only in old test rows), `source` (`manual` for a typed payment, including manual entry from a stored screenshot; old `receipt` rows from the removed OCR flow may remain), `reviewed` (boolean), `paidAt` (the date and time of the payment, chosen by the user, never in the future), `createdAt` (when it was recorded), `upiRef` (nullable, legacy). If the current store already has a date field, keep its name and ask before adding a second one. `confirmedAt` and the sources `qr`, `friend` and `quick_add` are no longer used. `reviewed` is deprecated (2026-11-18): kept on old rows only. Every new payment is created at verify/save time with `reviewed = true`. The "Not verified" marker, the History "Not verified" filter and `PayRow.notVerified` retire.

**stored screenshots** (JSON index in AsyncStorage at `trackpay.pendingItems.v1`; image files under `documentDirectory/pending/`): `id`, `imagePath` (file:// URI), `originalName` (nullable), `capturedAt`, `paymentId` (nullable — set when the user verifies and a payment or lending record is created). Old rows may still carry extra `status`, `scanResult` and `error` fields from the removed OCR flow; JSON parse ignores them. There is no scanning status or `sweepInterrupted`.

**settings and profile** (key-value): theme (`dark`, `light`, `auto`); limit on/off and `limitPaise`; quiet hours (start and end minute, default 23:00 to 07:00); reminder times (1 to 6 times as minutes since midnight, default 10:00, 14:00, 18:00, 21:00); `lastReminderTime` and `noPaymentsTapped` (daily-reminder skip state, added in Phase 8); `backupReminderEnabled` (default on); `lastExport` (time of the last export); `limitAlertsFired` (the month and which of 80 and 100 already fired); lock-screen details on/off (default off); and the profile: `firstName`, `surname`, `avatarUri` (nullable), `onboarded` (boolean). `preferredUpiPackage` and the persistent quick-add switch are no longer used. Lending records live in a separate key-value store at `trackpay:lending.v1` (`src/data/lending.ts`), additive to settings, no migration.

Adding keys is additive and needs no migration. Renaming a key, changing a value's shape, and moving payments from AsyncStorage to SQLite need a numbered migration and a test.

## 6. Payment lifecycle

```
shared or picked screenshot -> copied to app storage -> stored screenshot row (paymentId null)
                             (no OCR or automatic reading; app exits)
stored screenshot -> open card -> Enter manually -> type amount/payee/date/category -> Verify -> payment created (reviewed = true); snapshot stays linked via paymentId for later review
stored screenshot -> Discard -> stored row removed, image deleted
payment or stored row removed -> linked screenshot image deleted too
manual add (add-payment screen) -> saved (reviewed = true)
saved payment       -> Edit    -> updated
saved payment       -> Delete  -> removed
```

- Only the user's actions create, change or remove a payment. The app never reads a screenshot automatically; the user enters every field by hand.
- A payment exists in the store only after the user has verified it from the stored-screenshot card (or added it manually). History has no unreviewed state.
- A stored screenshot shows its image and Enter manually; it has no scan status, duplicate flag or error state. The user can enter it manually or discard it.
- Totals count every payment in the store. Old `failed` test rows are never counted.
- There is no retry of a payment. Track Pay does not start payments.
```

## 7. Money and analytics definitions

All amounts are integer paise. These definitions are the single source for every screen; tests live in `src/domain/__tests__`. Stored screenshots never feed analytics; only user-verified payments count.

| Term | Definition | Example (11 Oct, limit ₹15,000, spent ₹3,630) |
|---|---|---|
| Spent | Sum of all payments for the month (old failed rows excluded) | ₹3,630 |
| Daily average so far | Spent ÷ days elapsed (today counts) | ₹330 a day |
| Projected month end (estimate) | Daily average × days in the month | ₹10,230 |
| Headroom | Limit − projected month end | ₹4,770 |
| Left | Limit − spent | ₹11,370 |
| Percent used | floor(spent ÷ limit × 100) | 24% |
| Allowance per day | floor(left ÷ days remaining) | ₹568 a day for 20 days |
| Versus last month | Spent this month so far vs spent in the same days last month | percent and amount |
| Limit alert thresholds | Percent used reaches 80, then 100 | once each per month |

Totals are only as complete as what the user records; each analytics screen says "Based on payments recorded in Track Pay".

## 8. Flows

**Share a screenshot:** the user pays in any UPI app and shares the success screenshot to Track Pay. The share-receipt page copies the image into app storage, appends a stored-screenshot row (`paymentId: null`), deletes the cache copy and exits within ~1 second. There is no OCR or automatic reading. The stored screenshot appears on the Pending Pod on Home.

**Pick from the gallery:** Add from screenshot opens the file picker (images, several at once). Each image is copied to app storage and becomes a stored-screenshot row (`paymentId: null`). No OCR runs at pick time. Same Pending Pod destination as a share.

**Add manually:** Add manually opens the `/add-payment` screen (two steps: amount then details). Saving creates a payment with `reviewed` true.

**See all screenshots:** the Pending Pod on Home shows a horizontal thumbnail strip, the count badge (total stored screenshots) and a **See all screenshots** button. That opens a grid of every stored screenshot grouped by capture date, with long-press multi-select, Select all/Deselect all, Cancel selection, Delete selected (with confirmation), and tap-to-open the pending card. There is no scan button, scan progress or scan status badge.

**Pending card:** tapping any stored screenshot opens a card — stored image on the top half, Back / `1 / N` pager / Discard in the header, and an **Enter manually** button. Enter manually shows the existing manual form (amount, payee, date, category, lending option) with no auto-filled fields. Verify creates the payment or lending record and links the screenshot by setting `paymentId`; the image stays linked for later review. Discard removes the stored row and deletes the image.

**Verify, edit, undo:** Verify from the stored-screenshot card creates the payment (see above) and posts the receipt notification. Edit opens the payment form with the values filled in. Undo removes a payment that was just saved. Delete asks for confirmation and names the payment; the linked screenshot image is deleted too.

**Daily log reminders:** the planner computes the next reminder times from `reminderTimes`. A time inside quiet hours is skipped, not moved. A reminder is skipped if a payment was logged, or No payments was tapped, since the previous reminder. **No payments** dismisses the notification and cancels the rest of that day's reminders. **Snooze 1 hour** posts it once more, unless that falls in quiet hours. The planner replaces the scheduled set when the app opens and after any change to the settings or the payments.

**Limit alerts:** after a payment is saved, if a limit is set and percent used has reached 80 (or 100) and that threshold has not fired this month, one notification is posted and recorded in `limitAlertsFired`. A new month starts clean. Editing or deleting a payment never un-fires a threshold.

**Backup reminder:** on the 1st of each month at 10:00, if the reminder is on and no export has happened since the 1st, a notification says to export the previous month's spend data. **Export now** opens the export choices (backup file or monthly PDF). **Remind me tomorrow** posts it once more the next day at 10:00.

**Onboarding:** splash waits for the database and settings to load, then routes: first launch goes to onboarding, otherwise Home. Skip sets `onboarded` and leaves the name empty.

**Lend money (verify as lending):** on the stored-screenshot card the user can switch the manual form to Lending instead of a normal payment. Verify then stores a lending record in `trackpay:lending.v1` (borrower, amount, date), links the stored screenshot via `paymentId`, and keeps the image. No payment row is created, no receipt notification fires, and spend/Analytics/History totals are untouched. The record appears on the /lending details page and as a Lended row inside History month groups (grouped by `lentAt`, with a "Lended" tag; tapping a row opens /lending).

**Plan note (2026-10-18, owner-approved):** "Database" resolves to the Phase 3 payments store; today the splash gate keys off `loadAppData()` (`src/data/loading.ts`), which loads settings/theme and profile only. **Ownership boundary (permanent):** 2.2 owns the splash gate and "routes on" (to `/home` in 2.2's scope); 2.4 owns the `onboarded` branch and the "first launch goes to onboarding" behavior. The 1.5 theme-flash gap closes in 2.2 via `expo-splash-screen.preventAutoHideAsync()` at module scope and `hideAsync()` after the load resolves.

## 9. Notifications

| Notification | Channel (importance) | Buttons |
|---|---|---|
| Payment received | Receipt confirmations (high) | Looks right, Edit, Undo |
| Daily log reminder | Daily log reminders (default) | Add screenshots, No payments, Snooze 1 hour |
| Limit alert | Limit alerts (high) | none (tap opens Analytics) |
| Backup reminder | Backup reminders (default) | Export now, Remind me tomorrow |

Lock-screen details are hidden by default; the lock screen shows generic text. Buttons that run without opening the app (Looks right, Undo, No payments, Snooze, Remind me tomorrow) must be verified on a real phone with the app swiped away, and again after the INTERNET permission is stripped. Reminders are inexact: `SCHEDULE_EXACT_ALARM` is not requested, so a reminder can arrive a few minutes late. All notification code lives in `src/notifications` so the library can be swapped.

## 10. Platform code

There is no custom native module. The share target comes from `expo-share-intent` plus the local config plugin `plugins/withShareIntentAttributes.js` (the old `app/+native-intent.ts` was deleted in 4-B.1 — its redirect dropped the `dataUrl`). There is no OCR: PaddleOCR, ONNX Runtime, Skia and their models were removed in A 10.1; stored screenshots are shown with React Native `Image`. A small Expo config plugin strips the INTERNET permission after prebuild. No Android source is tracked in git.

## 11. Permissions

Notifications only, asked when needed and after an explanation dialog. The share sheet and the file picker need no permission. No camera, no storage or media access, no INTERNET. The optional profile photo was skipped (Step 2.5).

## 12. Dependency and build policy

- Expo packages are added with `npx expo install`, never plain `npm install`.
- After any dependency change: `npx expo install --check`, `npm ci --dry-run --include=dev`, then commit `package.json` and `package-lock.json` together.
- Pin Node in `eas.json` (`"node": "20.19.4"`) so EAS and local installs use the same npm family.
- Releases are built with EAS (`preview` profile makes an installable APK). Local builds with JDK 17 are used when the EAS quota is used up.
- Dependencies change only when a step lists it: `expo-camera` is removed in 4-B.0, `expo-sqlite` is added in 4-C.1.

## 13. Known risks

| Risk | Mitigation |
|---|---|
| User mistypes an amount or payee while viewing the screenshot | The stored image is shown on the same card as the manual form; Verify saves exactly the typed values; every field stays editable and payments can be deleted with confirmation |
| Stored screenshot contains private payment details | Kept only in app-private storage (`documentDirectory/pending/`), never uploaded, INTERNET stripped, deleted when the payment or stored row is removed |
| UPI apps change their success screens | Nothing is parsed; the stored image is just a reference for manual entry, and manual add remains available |
| OS kills the app while screenshots are stored | Stored-screenshot rows have no scan status; the index and images persist and reopen on the next launch |
| A failed or pending screenshot is shared | Nothing is created automatically; the user can discard it or enter a payment by hand |
| Stripping INTERNET or the exact-alarm permission breaks notify-kit | Re-test R6, R7, R10 after the plugin lands; reminders are inexact by design |
| Android lets users block a notification channel | Say so in Settings; never promise limit alerts cannot be silenced |
| Phone brands kill background work | Scheduled notifications, a battery-settings shortcut, device tests |
| Light theme colours fail contrast (primary label 4.1:1; amber, emerald, rose text on white) | `DESIGN-TOKENS.md` proposes darker text tokens; resolved in design step D7.2 |
| Data loss if the phone is lost | Export and import, and the monthly backup reminder |
| Totals are incomplete if the user forgets to log | Four daily log reminders; the footer says "Based on payments recorded in Track Pay" |
| A growing JSON blob in AsyncStorage gets slow | Step 4-C.1 moves payments to SQLite before analytics is built |