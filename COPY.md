# COPY (all text in the app)

Every piece of user-visible text, grouped by screen. Generated from `DESIGN.md`; if the two disagree, fix `DESIGN.md` first and regenerate this file. In code the strings may live in `src/ui/copy.ts`. Do not reword, add exclamation marks, or add jokes. `{n}`, `{app}`, `{Month}` are filled in by the app.

## Splash

- Track Pay

## Onboarding

- Skip for now
- First name
- Surname
- Good morning, {First name}
- Good morning
- Continue
- Set a monthly limit
- Continue to App

## Top bar (all tab screens)

- Track Pay
- Profile

## Home

- Good morning, {First name}
- {Month}
- Spend on {Month}
- Limit ₹15,000
- 24% used
- Left ₹11,370
- Allowance a day ₹568
- Over by ₹X
- ₹X left
- Based on payments recorded in Track Pay
- Add from screenshot
- Add manually
- Pay in any UPI app, then share the success screenshot here.
- This month at a glance
- DAILY PACE · ₹330 · a day
- MONTH-END ESTIMATE · ₹10,230 · estimate
- VERSUS LAST MONTH · ↓ 12% · ₹495 less
- Analytics
- Recent payments
- History
- Not verified
- No payments yet. Share a payment screenshot or add one by hand.
- ₹60 · Food
- Today
- Oct 10
- Oct 10, 2025

## Receipt result

- Payment added
- To
- Check these against your payment. They were read from your screenshot.
- Looks right
- Edit
- Undo
- This payment is already in Track Pay.
- Done
- Couldn't read this screenshot. Nothing was saved.
- Enter manually
- Close
- This screenshot shows a payment that did not go through. Nothing was saved.

## Batch result

- Screenshots read
- {n} added
- {n} already added
- {n} couldn't be read
- Review
- Done

## Pending receipts (Home pod and Verify Pending)

- 1 pending receipt
- {n} pending receipts
- See all screenshots
- Start scanning
- All screenshots scanned
- No screenshots scanned yet.
- {n} screenshot{s} scanned
- Not scanned
- Scanning
- Ready
- Verified
- Error
- Loading…
- No pending receipts.
- Receipt not found.
- Back
- Pending receipt
- Delete payment to {payee}?
- Delete
- Delete selected
- Cancel selection
- Select all
- Deselect all
- Scan selected
- {n} selected
- Delete {n} screenshot{s}?

## Analytics (title "Analytics", month picker "{Month} ▾")

- Analytics
- Based on payments recorded in {Month} {Year}
- Lending / Due
- Monthly limit & pace
- {percent}% used
- Limit ₹{limit}
- Daily avg
- Projected
- estimate
- vs last month, same days: {+/-}{n}% ({amount})
- Categories
- 6-month trend
- Top payee: {payee}
- Top payees
- Weekdays
- Calendar
- {Month} ▾
- No spending this month
- ● Most spent
- ● Least spent

## Lending

- Lending / Due
- Total due
- Pending
- Returned
- No lendings yet.
- Repay
- Edit
- Delete
- Lent on
- Enter a repayment between ₹1 and the pending amount
- Save these changes to the loan?
- Save changes
- Delete {amount} lent to {name}?

## History (title "History", filter "All ▾")

- History
- All ▾
- Not verified ({n})
- Search payee, note or category
- {Month} {Year}
- Spent ₹X
- Export data
- No payments yet.
- No payments found.
- Lended
- Select all
- Cancel all
- Delete selected
- Cancel selection
- {n} selected
- Delete {n} payment{s}?

## Settings

- Dark, Light, Auto
- Home and Analytics show what is left
- Limit per month
- +₹2,000
- +₹5,000
- −₹1,000
- Limit alerts at 80% and 100% are always on while a limit is set.
- Daily reminders
- Reminder times
- No reminders from 11 pm to 7 am
- Monthly backup reminder
- Show details on lock screen
- Off: notifications only say a payment was added
- Battery settings
- Save all payments as a backup file
- Restore payments from a backup file
- Pick a month and save it as a PDF
- trackpay_export_{year}_{month}.json · {n} records
- Track Pay keeps everything on this phone. It records payments you share as screenshots or add by hand. It does not detect payments made elsewhere and it never starts a payment.

## 2. Dialogs (centred)

- Paid in another UPI app
- Amount
- To whom
- What was this for?
- Merchant or recipient name
- e.g. Coffee, groceries, monthly bill
- Now
- Date
- Cancel
- Save
- Save changes
- Delete payment
- ₹60 to Bikash Murmu will be removed from your history and totals. This cannot be undone.
- Delete
- {n} payments, Jan to Oct 2026
- Merge with my data
- Adds {n} new payments and skips duplicates.
- Replace everything
- Erases your {n} payments on this phone first.
- Import
- Could not import
- The file could not be read. Pick a backup that was exported from Track Pay.
- Pick another file
- Close
- This file contains all your payments and is not encrypted. Anyone who gets it can read it. Keep it somewhere private.
- Export
- Backup file
- Monthly PDF statement
- Continue
- Choose a month
- Create PDF
- How many times a day
- Add reminder time
- Edit
- Reminders wait until quiet hours end
- From
- To
- Pick the same time for both to turn quiet hours off.
- Done
- Get reminders and payment receipts
- Track Pay tells you when a screenshot was read, reminds you to log payments, and warns you near your limit. Never at night.
- Not now
- Allow

## 3. Phone notifications

- Payment added
- ₹60 to Bikash Murmu · Food · Oct 10, 2:14 pm
- Looks right
- Edit
- Undo
- Couldn't read this screenshot
- Nothing was saved.
- Enter manually
- Already added
- ₹60 to Bikash Murmu is already in Track Pay.
- {n} payments added
- Tap to review them.
- Review
- Any payments to add?
- Share your payment screenshots to keep your month complete.
- Add screenshots
- No payments
- Snooze 1 hour
- 80% of your limit used
- ₹12,000 of ₹15,000 spent in October.
- Monthly limit reached
- You have spent ₹15,000 of ₹15,000 in October.
- Back up your {Month} spending
- Export last month's payments so you do not lose them.
- Export now
- Remind me tomorrow
- Payment added from screenshot
- Time to log your payments
- Limit update
- Unlock to see details
- Receipt confirmations
- Daily log reminders
- Limit alerts
- Backup reminders

## 4. States and rules

- Today
- Mon D
- Mon D, YYYY
- October 2026
- Unknown

## 5. Validation messages (under the field)

- Enter an amount greater than ₹0
- Use at most 2 decimal places
- That amount is too large
- Choose today or an earlier date
- To whom
- What was this for?

## 6. Toasts

- Couldn't save the payment. Try again.
- Backup file is not valid. Nothing was changed.
- Backup is from a newer version of the app.
- Payment deleted
- Payment added
- Marked as verified
- Backup saved
- PDF ready
## Stitch design — approved ST1–ST4 strings (2026-12-14)

- Scan UPI receipts. Own your spend.
- Loading ledger…
- v{version}
- Set up your profile
- Stored locally on your device. No account needed.
- Preview
- Surname (optional)
- {Month} {Year}
- {percent}% used
- of {amount} limit
- Excludes lending
- Analytics glance
- Analytics →
- Daily avg
- Top cat
- Vs {month}
- History →
- {n} borrower(s) pending
- Add screenshot
- Pay in any UPI app and share the screenshot here.
- No payments yet. Share a UPI screenshot or add one manually to begin.
- Recent payments
- Pending receipts
- See all

## Stitch design — approved ST5–ST11 strings (2026-12-14, Q22–Q41 at defaults)

- Settings: Settings; Local profile (shown only when no name is set, Q40); Edit; Monthly limit; Limit alerts always on; Daily reminder; Data & backup; Last: {date}; Export; Import; PDF; privacy footer: "Track Pay keeps everything on this phone. It records payments you share as screenshots or add by hand. It does not detect payments made elsewhere and it never starts a payment."
- History: From / To with placeholder YYYY-MM-DD (Q24: date filters only, "Not verified" stays retired).
- Analytics: Monthly limit & pace; Projected; Categories; 6-month trend; Top payee: {payee}; Top payees; Weekdays; Calendar; {Month} ▾.
- Verify Pending: back button; count; See all; Start scanning (see Q25/Q26 at defaults: capture-date groups, selection badge top-left).
- Lending: Total due; borrowers count pending ("2 active" counts grouped borrowers, Q39).
- Dialogs: Optional note; What was this for?; Merchant or recipient name (Q36, Q37 at defaults; the "Enter whole rupees" and "Use at most 2 decimal places" split is resolved as paise validation with the current message, Q35).

## Stitch design — ST8–ST11 gap fixes (2026-12-18)

- Verify Pending: Select all (header button, enters selection with every receipt selected).
- Pending card pager: {current} / {total} (header of the receipt page).
- Lending: {n} active (n = borrowers with a pending amount above ₹0, Q39).
- Add/Edit payment note placeholder: Optional note (replaces "e.g. Coffee, groceries, monthly bill").
- Category icons (no renames): Food = Utensils, Shopping = ShoppingBag, Bills = Receipt, Transport = Car, Other = ShoppingBasket, Lending = Handshake.

## Stitch design — A 9.6 two-step Add Payment (owner, 2026-12-20)

- Add payment
- add
- Use {amount} as the amount
- Backspace
- Received
- Spend
- Edit amount
- To whom
- Borrower
- what for?
- lending
- Add category
- Category chips: Food, Travel, Groceries, Bills
- Swiggy, Rohan, Uber...
- Lunch, cab, split...
- Category
- Date
- Now
- Cancel
- Save
- + Add another
