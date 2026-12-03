// Receipt notifications (Step 8.2).
//
// ARCHITECTURE.md §9 (channels and buttons), GUARDRAILS.md §2.5 and §4.5,
// EVALS R6, R7, R10.
//
// This file only builds and posts notifications and dispatches button presses.
// The data layer owns storage; nothing here validates or decides what a
// payment is.
//
// Buttons that act without opening the app (Looks right, Undo, Close) run in
// the background handler, which is registered at module scope so it exists as
// soon as the bundle loads. app/_layout.tsx imports this module for that
// reason. Buttons that need the UI (Edit, Enter manually, Review) set
// launchActivity, so Android opens the app and this handler does nothing.

import notifee, { AndroidVisibility, EventType, type Notification } from 'react-native-notify-kit';
import { CHANNELS } from './channels';
import { formatMoney } from '../ui/Money';
import { deletePaymentById, markPaymentReviewed } from '../data/payments';

const COULD_NOT_READ_ID = 'receipt-could-not-read';
const ALREADY_ADDED_ID = 'receipt-already-added';
const BATCH_ID = 'receipt-batch';

function receiptNotificationId(paymentId: string): string {
  return `receipt-${paymentId}`;
}

export async function ensureReceiptChannel(): Promise<void> {
  await notifee.createChannel(CHANNELS.receipt);
}

// A payment read from a screenshot. The body always carries the payee and
// amount so the notification shade is useful when unlocked; with details off
// the notification is SECRET, so a secure lock screen hides it. With details
// on it is PUBLIC and the full text shows (GUARDRAILS §2.5).
export async function postReceiptNotification(
  paymentId: string,
  payeeName: string,
  amountPaise: number,
  showDetails: boolean,
): Promise<void> {
  await ensureReceiptChannel();

  const body = `${formatMoney(amountPaise)} to ${payeeName}`;

  await notifee.displayNotification({
    id: receiptNotificationId(paymentId),
    title: 'Payment added',
    body,
    data: { paymentId },
    android: {
      channelId: CHANNELS.receipt.id,
      visibility: showDetails ? AndroidVisibility.PUBLIC : AndroidVisibility.SECRET,
      actions: [
        { pressAction: { id: 'looks_right' }, title: 'Looks right' },
        { pressAction: { id: 'edit', launchActivity: 'default' }, title: 'Edit' },
        { pressAction: { id: 'undo' }, title: 'Undo' },
      ],
    },
  });
}

// A screenshot the parser refused. Nothing was saved (GUARDRAILS §1.1).
export async function postCouldNotReadNotification(): Promise<void> {
  await ensureReceiptChannel();

  await notifee.displayNotification({
    id: COULD_NOT_READ_ID,
    title: "Couldn't read this screenshot",
    body: 'Nothing was saved.',
    android: {
      channelId: CHANNELS.receipt.id,
      actions: [
        { pressAction: { id: 'enter_manually', launchActivity: 'default' }, title: 'Enter manually' },
        { pressAction: { id: 'close' }, title: 'Close' },
      ],
    },
  });
}

// The screenshot matches a payment that is already stored. No buttons: the
// body tap opens the app.
export async function postAlreadyAddedNotification(existingPayee: string): Promise<void> {
  await ensureReceiptChannel();

  const notification: Notification = {
    id: ALREADY_ADDED_ID,
    title: 'Already added',
    body: 'This payment is already in Track Pay.',
    data: { existingPayee },
    android: { channelId: CHANNELS.receipt.id },
  };

  await notifee.displayNotification(notification);
}

// One grouped notification for a batch scan, never one per screenshot (R12).
export async function postBatchNotification(count: number): Promise<void> {
  await ensureReceiptChannel();

  await notifee.displayNotification({
    id: BATCH_ID,
    title: 'Screenshots read',
    body: `${count} payments added`,
    android: {
      channelId: CHANNELS.receipt.id,
      actions: [
        { pressAction: { id: 'review', launchActivity: 'default' }, title: 'Review' },
        { pressAction: { id: 'done' }, title: 'Done' },
      ],
    },
  });
}

// Runs a button press. Exported so the tests can exercise it without the
// native event bridge. `paymentId` comes from the notification data; when it
// is missing the action is ignored rather than guessed.
export async function handleReceiptAction(actionId: string | undefined, paymentId: string | null): Promise<void> {
  if (actionId === 'looks_right' && paymentId) {
    await markPaymentReviewed(paymentId);
    await notifee.cancelNotification(receiptNotificationId(paymentId));
    return;
  }

  if (actionId === 'undo' && paymentId) {
    await deletePaymentById(paymentId);
    await notifee.cancelNotification(receiptNotificationId(paymentId));
    return;
  }

  if (actionId === 'close') {
    await notifee.cancelNotification(COULD_NOT_READ_ID);
    return;
  }

  if (actionId === 'done') {
    await notifee.cancelNotification(BATCH_ID);
  }
}

function paymentIdFrom(event: { detail: { notification?: Notification | null } }): string | null {
  const data = event.detail.notification?.data;
  const paymentId = data?.paymentId;
  return typeof paymentId === 'string' && paymentId.length > 0 ? paymentId : null;
}

// Registered once by app/_layout.tsx at module scope: the handler must exist
// before any notification action can arrive, including when the app was
// swiped away (R10). Registration is explicit so importing this module in
// tests does not touch the native bridge.
let registered = false;

export function registerReceiptHandlers(): void {
  if (registered) return;
  registered = true;

  notifee.onBackgroundEvent(async (event) => {
    if (event.type !== EventType.ACTION_PRESS) return;
    await handleReceiptAction(event.detail.pressAction?.id, paymentIdFrom(event));
  });

  // The same buttons while the app is open. Foreground presses never reach
  // the background handler.
  notifee.onForegroundEvent((event) => {
    if (event.type !== EventType.ACTION_PRESS) return;
    void handleReceiptAction(event.detail.pressAction?.id, paymentIdFrom(event));
  });
}
