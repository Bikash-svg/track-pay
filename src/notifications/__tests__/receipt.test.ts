import {
  handleReceiptAction,
  postAlreadyAddedNotification,
  postBatchNotification,
  postCouldNotReadNotification,
  postReceiptNotification,
} from '../receipt';
import { deletePaymentById, markPaymentReviewed } from '../../data/payments';

jest.mock('react-native-notify-kit', () => {
  const mockNotifee = {
    createChannel: jest.fn().mockResolvedValue(undefined),
    displayNotification: jest.fn().mockResolvedValue(undefined),
    cancelNotification: jest.fn().mockResolvedValue(undefined),
    onBackgroundEvent: jest.fn(),
    onForegroundEvent: jest.fn(),
  };
  return {
    __esModule: true,
    default: mockNotifee,
    AndroidImportance: { HIGH: 4 },
    AndroidVisibility: { PRIVATE: 0, PUBLIC: 1, SECRET: 2 },
    EventType: { ACTION_PRESS: 2, PRESS: 1 },
  };
});

jest.mock('../../data/payments', () => ({
  loadPayments: jest.fn().mockResolvedValue([]),
  markPaymentReviewed: jest.fn().mockResolvedValue(undefined),
  deletePaymentById: jest.fn().mockResolvedValue(undefined),
}));

const mockNotifee = jest.requireMock('react-native-notify-kit').default;
const mockMarkReviewed = markPaymentReviewed as jest.Mock;
const mockDeletePayment = deletePaymentById as jest.Mock;

function lastNotification(): any {
  const calls = mockNotifee.displayNotification.mock.calls;
  return calls[calls.length - 1][0];
}

describe('receipt notifications', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('posts a receipt on the receipt channel with Looks right, Edit and Undo', async () => {
    await postReceiptNotification('pay-1', 'Test Payee', 6000, false);

    expect(mockNotifee.createChannel).toHaveBeenCalledWith({
      id: 'tp-receipt-channel',
      name: 'Receipt confirmations',
      importance: 4,
    });

    const notification = lastNotification();
    expect(notification.id).toBe('receipt-pay-1');
    expect(notification.data).toEqual({ paymentId: 'pay-1' });
    expect(notification.android.channelId).toBe('tp-receipt-channel');
    expect(notification.android.actions.map((a: any) => a.pressAction.id)).toEqual([
      'looks_right',
      'edit',
      'undo',
    ]);
  });

  it('shows payee and amount in the shade, hidden on a secure lock screen unless details are on', async () => {
    await postReceiptNotification('pay-1', 'Test Payee', 6000, false);
    expect(lastNotification().body).toBe('₹60 to Test Payee');
    expect(lastNotification().android.visibility).toBe(2); // SECRET

    await postReceiptNotification('pay-1', 'Test Payee', 6000, true);
    expect(lastNotification().body).toBe('₹60 to Test Payee');
    expect(lastNotification().android.visibility).toBe(1); // PUBLIC
  });

  it('offers Enter manually when the screenshot could not be read', async () => {
    await postCouldNotReadNotification();

    const notification = lastNotification();
    expect(notification.title).toBe("Couldn't read this screenshot");
    expect(notification.body).toBe('Nothing was saved.');
    expect(notification.android.actions.map((a: any) => a.pressAction.id)).toEqual([
      'enter_manually',
      'close',
    ]);
  });

  it('says Already added without offering an action', async () => {
    await postAlreadyAddedNotification('Test Payee');

    const notification = lastNotification();
    expect(notification.title).toBe('Already added');
    expect(notification.android.actions).toBeUndefined();
  });

  it('reports the batch count in one grouped notification', async () => {
    await postBatchNotification(3);

    const notification = lastNotification();
    expect(notification.title).toBe('Screenshots read');
    expect(notification.body).toBe('3 payments added');
    expect(notification.android.actions.map((a: any) => a.pressAction.id)).toEqual(['review', 'done']);
  });
});

describe('receipt actions with the app closed', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('R6: Looks right marks exactly that payment reviewed and dismisses it', async () => {
    await handleReceiptAction('looks_right', 'pay-1');

    expect(mockMarkReviewed).toHaveBeenCalledTimes(1);
    expect(mockMarkReviewed).toHaveBeenCalledWith('pay-1');
    expect(mockNotifee.cancelNotification).toHaveBeenCalledWith('receipt-pay-1');
    expect(mockDeletePayment).not.toHaveBeenCalled();
  });

  it('R7: Undo deletes exactly that payment and dismisses it', async () => {
    await handleReceiptAction('undo', 'pay-1');

    expect(mockDeletePayment).toHaveBeenCalledTimes(1);
    expect(mockDeletePayment).toHaveBeenCalledWith('pay-1');
    expect(mockNotifee.cancelNotification).toHaveBeenCalledWith('receipt-pay-1');
    expect(mockMarkReviewed).not.toHaveBeenCalled();
  });

  it('does nothing in the background for Edit, Enter manually and Review', async () => {
    await handleReceiptAction('edit', 'pay-1');
    await handleReceiptAction('enter_manually', null);
    await handleReceiptAction('review', null);

    expect(mockMarkReviewed).not.toHaveBeenCalled();
    expect(mockDeletePayment).not.toHaveBeenCalled();
  });

  it('dismisses the batch notification on Done', async () => {
    await handleReceiptAction('done', null);

    expect(mockNotifee.cancelNotification).toHaveBeenCalledWith('receipt-batch');
  });

  it('ignores an action with no payment id instead of guessing', async () => {
    await handleReceiptAction('undo', null);

    expect(mockDeletePayment).not.toHaveBeenCalled();
    expect(mockMarkReviewed).not.toHaveBeenCalled();
  });
});
