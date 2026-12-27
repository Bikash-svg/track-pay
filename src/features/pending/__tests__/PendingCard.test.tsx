import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { Alert, FlatList, Image, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import { light } from '../../../ui/theme';
import { PendingCard } from '../PendingCard';
import { router } from 'expo-router';

const mockLoadAll = jest.fn();
const mockRemoveOne = jest.fn();
const mockMarkVerified = jest.fn();
const mockAddPayment = jest.fn();
const mockUpdatePayment = jest.fn();
const mockDeletePayment = jest.fn();
const mockOpen = jest.fn();
const mockClose = jest.fn();
const mockLoadLendings = jest.fn();
const mockAddLending = jest.fn();
const mockPostReceiptNotification = jest.fn();
const mockGetLockScreenDetails = jest.fn();
const mockPayments: any[] = [];

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useFocusEffect: (cb: any) => { if (typeof cb === 'function') cb(); },
  useLocalSearchParams: () => ({ id: 'test-id' }),
}));

jest.mock('../../../data/pendingItems', () => ({
  loadAll: () => mockLoadAll(),
  removeOne: (...args: any[]) => mockRemoveOne(...args),
  markVerified: (...args: any[]) => mockMarkVerified(...args),
}));

jest.mock('../../../data/payments', () => ({
  usePayments: () => ({
    addPayment: mockAddPayment,
    updatePayment: mockUpdatePayment,
    deletePayment: mockDeletePayment,
    payments: mockPayments,
  }),
}));

jest.mock('../../../data/lending', () => ({
  loadLendings: () => mockLoadLendings(),
  addLending: (...args: any[]) => mockAddLending(...args),
  deleteLending: jest.fn(),
  updateLending: jest.fn(),
}));

jest.mock('../../../notifications/receipt', () => ({
  postReceiptNotification: (...args: any[]) => mockPostReceiptNotification(...args),
}));

jest.mock('../../../data/settings', () => ({
  getLockScreenDetails: () => mockGetLockScreenDetails(),
}));

jest.mock('../../../ui/DialogProvider', () => ({
  useDialog: () => ({
    open: mockOpen,
    close: mockClose,
    visible: false,
  }),
}));

const SECOND = {
  id: 'second-id',
  imagePath: 'file:///second.jpg',
  originalName: null,
  capturedAt: 2,
  paymentId: null,
};

const ITEM = {
  id: 'test-id',
  imagePath: 'file:///x.jpg',
  originalName: null,
  capturedAt: 1,
  paymentId: null,
};

const VERIFIED = {
  id: 'verified-id',
  imagePath: 'file:///verified.jpg',
  originalName: null,
  capturedAt: 1,
  paymentId: 'p1',
};

const LENDING_RECORD = {
  id: 'lending-1',
  borrowerName: 'Asha',
  amountPaise: 25000,
  repaidPaise: 0,
  note: null,
  createdAt: 1,
  updatedAt: 1,
  lentAt: 1,
};

const PAYMENT = {
  id: 'p1',
  amountPaise: 12345,
  payeeName: 'Test Payee',
  payeeVpa: null,
  label: null,
  category: 'Other',
  status: 'success',
  source: 'manual',
  reviewed: true,
  createdAt: 1,
  paidAt: null,
  upiRef: null,
};

const TEST_INSETS = { top: 24, right: 0, bottom: 24, left: 0 } as const;

function wrap(node: React.ReactNode) {
  return (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 392, height: 844 },
        insets: TEST_INSETS,
      }}
    >
      <ThemeProvider>{node}</ThemeProvider>
    </SafeAreaProvider>
  );
}

async function renderCard() {
  let root: any;
  await act(async () => {
    root = create(wrap(<PendingCard />));
  });
  return root;
}

function textOf(node: any): string {
  const parts: string[] = [];
  const walk = (value: any) => {
    if (value == null || typeof value === 'boolean') return;
    if (typeof value === 'string' || typeof value === 'number') {
      parts.push(String(value));
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    if (value.props) walk(value.props.children);
  };
  walk(node.props?.children);
  return parts.join('');
}

function findAllButtons(root: any, label: string) {
  return root.root.findAll(
    (node: any) =>
      typeof node.props?.onPress === 'function' &&
      node.props?.accessibilityRole === 'button' &&
      textOf(node) === label,
    { deep: true },
  );
}

function findButton(root: any, label: string) {
  return findAllButtons(root, label)[0];
}

function findField(root: any, label: string) {
  return root.root.findAll(
    (node: any) =>
      typeof node.props?.onChangeText === 'function' &&
      node.props?.accessibilityLabel === label,
    { deep: true },
  )[0];
}

async function openManualForm(root: any) {
  const enter = findButton(root, 'Enter manually');
  expect(enter).toBeTruthy();
  await act(async () => {
    enter.props.onPress();
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockPayments.length = 0;
  mockLoadAll.mockResolvedValue([ITEM]);
  mockLoadLendings.mockResolvedValue([]);
  mockGetLockScreenDetails.mockResolvedValue(false);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('PendingCard', () => {
  it('renders without crashing', async () => {
    const root = await renderCard();
    const json = JSON.stringify(root.toJSON());
    expect(json).toBeTruthy();
  });

  it('shows the stored screenshot and Enter manually with no scan controls', async () => {
    const root = await renderCard();

    expect(root.root.findAllByType(Image)).toHaveLength(1);
    expect(findButton(root, 'Enter manually')).toBeTruthy();
    expect(findButton(root, 'Scan')).toBeFalsy();
    expect(findButton(root, 'Scan again')).toBeFalsy();
    expect(findButton(root, 'Start scanning')).toBeFalsy();
    const text = textOf(root.toJSON());
    expect(text).not.toContain('Not scanned');
    expect(text).not.toContain('Scanning');
    expect(text).not.toContain('Scanned');
  });

  it('Enter manually opens the empty manual form with lending option', async () => {
    const root = await renderCard();
    await openManualForm(root);

    expect(findField(root, 'Amount').props.value).toBe('');
    expect(findField(root, 'Payee').props.value).toBe('');
    expect(findField(root, 'Date').props.value).toBe('');
    expect(findButton(root, 'Verify payment')).toBeTruthy();
    expect(findAllButtons(root, 'Lending')).toHaveLength(1);
    expect(findButton(root, 'Enter manually')).toBeFalsy();
  });

  it('manual Verify saves a payment linked to the stored screenshot and posts the receipt notification', async () => {
    mockLoadAll.mockResolvedValue([ITEM]);
    mockAddPayment.mockResolvedValue(PAYMENT);

    const root = await renderCard();
    await openManualForm(root);
    await act(async () => {
      findField(root, 'Amount').props.onChangeText('123.45');
      findField(root, 'Payee').props.onChangeText('Test Payee');
      findField(root, 'Date').props.onChangeText('2020-01-02 03:04');
    });
    await act(async () => {
      findButton(root, 'Verify payment').props.onPress();
    });

    expect(mockAddPayment).toHaveBeenCalledWith({
      amountPaise: 12345,
      payeeName: 'Test Payee',
      label: null,
      category: 'Other',
      createdAt: new Date(2020, 0, 2, 3, 4),
      paidAt: null,
      source: 'manual',
      reviewed: true,
    });
    expect(mockMarkVerified).toHaveBeenCalledWith('test-id', 'p1');
    expect(mockPostReceiptNotification).toHaveBeenCalledWith('p1', 'Test Payee', 12345, false);
    expect(mockAddLending).not.toHaveBeenCalled();
  });

  it('Discard asks first and removes the pending row and its image', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((() => {}) as any);
    const root = await renderCard();

    act(() => {
      findButton(root, 'Discard').props.onPress();
    });

    expect(alertSpy).toHaveBeenCalledTimes(1);
    const [title, , buttons] = alertSpy.mock.calls[0] as any[];
    expect(title).toBe('Delete this receipt?');
    const deleteButton = buttons.find((b: any) => b.text === 'Delete');
    expect(deleteButton).toBeTruthy();
    await act(async () => {
      await deleteButton.onPress();
    });

    expect(mockRemoveOne).toHaveBeenCalledWith('test-id');
    expect(router.back).toHaveBeenCalled();
  });

  it('header row shows Back, the pager pill and Discard with the current page number', async () => {
    mockLoadAll.mockResolvedValue([ITEM, SECOND]);

    const root = await renderCard();

    const header = root.root.findAll(
      (node: any) => node.props?.testID === 'pending-card-header',
      { deep: true },
    )[0];
    expect(header).toBeTruthy();
    const headerText = textOf(header);
    expect(headerText).toContain('1 / 2');
    expect(headerText).toContain('Back');
    expect(headerText).toContain('Discard');
  });

  it('shows Edit payment and Remove payment on a fresh mount of a verified row', async () => {
    mockLoadAll.mockResolvedValue([VERIFIED]);
    mockPayments.push(PAYMENT);

    const root = await renderCard();

    expect(findButton(root, 'Edit payment')).toBeTruthy();
    expect(findButton(root, 'Remove payment')).toBeTruthy();
    expect(findButton(root, 'Enter manually')).toBeFalsy();
  });

  it('verified payment and lending blocks use the folder card', async () => {
    const { FolderCard } = require('../../../ui/FolderCard');
    mockLoadAll.mockResolvedValue([VERIFIED]);
    mockPayments.push(PAYMENT);

    const root = await renderCard();

    const folder = root.root.findAll((node: any) => node.type === FolderCard, { deep: true });
    expect(folder.length).toBeGreaterThan(0);
    expect(textOf(folder[0])).toContain('Edit payment');
  });

  it('Edit opens the prefilled dialog and saves with the persisted payment id', async () => {
    mockLoadAll.mockResolvedValue([VERIFIED]);
    mockPayments.push(PAYMENT);

    const root = await renderCard();
    const edit = findButton(root, 'Edit payment');
    expect(edit).toBeTruthy();

    act(() => {
      edit.props.onPress();
    });

    expect(mockOpen).toHaveBeenCalledTimes(1);
    const dialog = mockOpen.mock.calls[0][0].children;
    expect(dialog.props.mode).toBe('edit');
    expect(dialog.props.initial.id).toBe('p1');

    const input = {
      amountPaise: 99900,
      payeeName: 'Edited Payee',
      label: null,
      category: 'Other',
      createdAt: new Date(1),
      source: 'manual',
      reviewed: true,
    };
    await act(async () => {
      await dialog.props.onSaved(input);
    });

    expect(mockUpdatePayment).toHaveBeenCalledWith('p1', input);
  });

  it('the edit dialog Delete asks first, then deletes exactly that payment', async () => {
    mockLoadAll.mockResolvedValue([VERIFIED]);
    mockPayments.push(PAYMENT);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((() => {}) as any);

    const root = await renderCard();
    act(() => {
      findButton(root, 'Edit payment').props.onPress();
    });

    const dialog = mockOpen.mock.calls[0][0].children;
    expect(typeof dialog.props.onDelete).toBe('function');
    act(() => {
      dialog.props.onDelete();
    });

    expect(alertSpy).toHaveBeenCalledTimes(1);
    const [title, , buttons] = alertSpy.mock.calls[0] as any[];
    expect(title).toBe('Delete payment to Test Payee?');
    const confirm = buttons.find((b: any) => b.text === 'Delete');
    await act(async () => {
      await confirm.onPress();
    });

    expect(mockDeletePayment).toHaveBeenCalledWith('p1');
    expect(mockClose).toHaveBeenCalled();
  });

  it('Remove asks first and deletes the persisted payment and its row', async () => {
    mockLoadAll.mockResolvedValue([VERIFIED]);
    mockPayments.push(PAYMENT);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((() => {}) as any);

    const root = await renderCard();
    const remove = findButton(root, 'Remove payment');
    expect(remove).toBeTruthy();

    act(() => {
      remove.props.onPress();
    });

    expect(alertSpy).toHaveBeenCalledTimes(1);
    const [title, message, buttons] = alertSpy.mock.calls[0] as any[];
    expect(title).toBe('Delete payment to Test Payee?');
    expect(message).toBeUndefined();

    const deleteButton = buttons.find((b: any) => b.text === 'Delete');
    expect(deleteButton).toBeTruthy();
    await act(async () => {
      await deleteButton.onPress();
    });

    expect(mockDeletePayment).toHaveBeenCalledWith('p1');
    expect(mockRemoveOne).toHaveBeenCalledWith('verified-id');
  });

  it('verified row renders its Image', async () => {
    mockLoadAll.mockResolvedValue([VERIFIED]);
    mockPayments.push(PAYMENT);

    const root = await renderCard();

    expect(root.root.findAllByType(Image)).toHaveLength(1);
  });

  it('Lending mode renders previous borrowers and tapping one fills To whom', async () => {
    mockLoadAll.mockResolvedValue([ITEM]);
    mockLoadLendings.mockResolvedValue([
      LENDING_RECORD,
      { ...LENDING_RECORD, id: 'lending-2', borrowerName: 'Ravi' },
      { ...LENDING_RECORD, id: 'lending-3', borrowerName: 'Asha' },
    ]);

    const root = await renderCard();
    await openManualForm(root);
    const lendingChip = findButton(root, 'Lending');
    expect(lendingChip).toBeTruthy();

    await act(async () => {
      lendingChip.props.onPress();
    });

    expect(findButton(root, 'Asha')).toBeTruthy();
    expect(findButton(root, 'Ravi')).toBeTruthy();

    await act(async () => {
      findButton(root, 'Asha').props.onPress();
    });

    expect(findField(root, 'To whom').props.value).toBe('Asha');
  });

  it('Lending verify blocks an empty To-whom field', async () => {
    mockLoadAll.mockResolvedValue([ITEM]);

    const root = await renderCard();
    await openManualForm(root);
    await act(async () => {
      findField(root, 'Amount').props.onChangeText('250');
      findButton(root, 'Lending').props.onPress();
    });
    await act(async () => {
      findField(root, 'To whom').props.onChangeText('');
    });

    await act(async () => {
      findButton(root, 'Verify payment').props.onPress();
    });

    expect(mockAddLending).not.toHaveBeenCalled();
    expect(mockMarkVerified).not.toHaveBeenCalled();
    const fieldWithError = root.root.findAll(
      (node: any) =>
        node.props?.label === 'To whom' && node.props?.error === 'To whom is required',
      { deep: true },
    )[0];
    expect(fieldWithError).toBeTruthy();
  });

  it('Lending verify stores a lending record and posts no receipt notification', async () => {
    mockLoadAll.mockResolvedValue([ITEM]);
    mockAddLending.mockResolvedValue(LENDING_RECORD);

    const root = await renderCard();
    await openManualForm(root);
    await act(async () => {
      findField(root, 'Amount').props.onChangeText('250');
      findButton(root, 'Lending').props.onPress();
    });
    await act(async () => {
      findField(root, 'To whom').props.onChangeText('Asha');
    });
    await act(async () => {
      findButton(root, 'Verify payment').props.onPress();
    });

    expect(mockAddLending).toHaveBeenCalledWith({
      borrowerName: 'Asha',
      amountPaise: 25000,
      note: null,
      lentAt: expect.any(Number),
    });
    expect(mockMarkVerified).toHaveBeenCalledWith('test-id', 'lending-1');
    expect(mockAddPayment).not.toHaveBeenCalled();
    expect(mockPostReceiptNotification).not.toHaveBeenCalled();
  });

  it('Lending verify passes the Date field value as lentAt', async () => {
    mockLoadAll.mockResolvedValue([ITEM]);
    mockAddLending.mockResolvedValue(LENDING_RECORD);

    const root = await renderCard();
    await openManualForm(root);
    await act(async () => {
      findField(root, 'Amount').props.onChangeText('250');
      findButton(root, 'Lending').props.onPress();
    });
    await act(async () => {
      findField(root, 'To whom').props.onChangeText('Asha');
      findField(root, 'Date').props.onChangeText('2026-03-05 09:30');
    });
    await act(async () => {
      findButton(root, 'Verify payment').props.onPress();
    });

    expect(mockAddLending).toHaveBeenCalledWith({
      borrowerName: 'Asha',
      amountPaise: 25000,
      note: null,
      lentAt: new Date(2026, 2, 5, 9, 30).getTime(),
    });
  });

  it('Lending verify with an empty Date falls back to now', async () => {
    mockLoadAll.mockResolvedValue([ITEM]);
    mockAddLending.mockResolvedValue(LENDING_RECORD);
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(123456789);

    const root = await renderCard();
    await openManualForm(root);
    await act(async () => {
      findField(root, 'Amount').props.onChangeText('250');
      findButton(root, 'Lending').props.onPress();
    });
    await act(async () => {
      findField(root, 'To whom').props.onChangeText('Asha');
      findField(root, 'Date').props.onChangeText('');
    });
    await act(async () => {
      findButton(root, 'Verify payment').props.onPress();
    });

    expect(mockAddLending).toHaveBeenCalledWith({
      borrowerName: 'Asha',
      amountPaise: 25000,
      note: null,
      lentAt: 123456789,
    });
    nowSpy.mockRestore();
  });

  it('renders exactly one Lending chip and it still switches to Lending mode', async () => {
    mockLoadAll.mockResolvedValue([ITEM]);
    mockLoadLendings.mockResolvedValue([LENDING_RECORD]);
    mockAddLending.mockResolvedValue(LENDING_RECORD);

    const root = await renderCard();
    await openManualForm(root);

    const lendingChips = findAllButtons(root, 'Lending');
    expect(lendingChips).toHaveLength(1);

    await act(async () => {
      findField(root, 'Amount').props.onChangeText('250');
      lendingChips[0].props.onPress();
    });

    expect(mockLoadLendings).toHaveBeenCalled();
    expect(findButton(root, 'Asha')).toBeTruthy();

    await act(async () => {
      findField(root, 'To whom').props.onChangeText('Asha');
    });
    await act(async () => {
      findButton(root, 'Verify payment').props.onPress();
    });

    expect(mockAddLending).toHaveBeenCalledWith({
      borrowerName: 'Asha',
      amountPaise: 25000,
      note: null,
      lentAt: expect.any(Number),
    });
    expect(mockAddPayment).not.toHaveBeenCalled();
  });

  it('loads old rows that still carry status and scanResult fields', async () => {
    const legacy = {
      ...ITEM,
      status: 'scanned',
      scanResult: {
        amountPaise: 100,
        payeeName: 'Old Payee',
        paidAt: 1,
        rawLines: [],
      },
      error: null,
    };
    mockLoadAll.mockResolvedValue([legacy]);

    const root = await renderCard();

    expect(findButton(root, 'Enter manually')).toBeTruthy();
    expect(findButton(root, 'Scan')).toBeFalsy();
    expect(findField(root, 'Amount')).toBeUndefined();
    await openManualForm(root);
    expect(findField(root, 'Amount').props.value).toBe('');
  });

  it('wraps the pager in one screen-level KAV with a scrollable page', async () => {
    mockLoadAll.mockResolvedValue([ITEM]);

    const root = await renderCard();

    const kavs = root.root.findAllByType(KeyboardAvoidingView);
    expect(kavs).toHaveLength(1);
    expect(kavs[0].findAllByType(FlatList)).toHaveLength(1);

    const scrollPages = root.root
      .findAllByType(ScrollView)
      .filter(
        (node: any) => node.props.keyboardShouldPersistTaps === 'handled',
      );
    expect(scrollPages.length).toBeGreaterThan(0);

    const image = root.root.findAllByType(Image)[0];
    let parent = image.parent;
    while (parent && parent.type !== ScrollView) {
      expect(parent.type).not.toBe(KeyboardAvoidingView);
      parent = parent.parent;
    }
    expect(parent).toBeTruthy();
  });

  it('paints the KAV, pager and pages with the canvas colour (no white bar)', async () => {
    mockLoadAll.mockResolvedValue([ITEM]);

    const root = await renderCard();

    const kav = root.root.findAllByType(KeyboardAvoidingView)[0];
    expect(kav.props.style.backgroundColor).toBe(light.canvas);

    const list = root.root.findAllByType(FlatList)[0];
    expect(list.props.style.backgroundColor).toBe(light.canvas);
    expect(list.props.contentContainerStyle.backgroundColor).toBe(light.canvas);

    const page = root.root
      .findAllByType(ScrollView)
      .find((node: any) => node.props.keyboardShouldPersistTaps === 'handled');
    expect(page).toBeTruthy();
    expect(page!.props.style.backgroundColor).toBe(light.canvas);
    expect(page!.props.contentContainerStyle.backgroundColor).toBe(light.canvas);
  });

  it('paints the outer container with the canvas and no bottom padding', async () => {
    mockLoadAll.mockResolvedValue([ITEM]);

    const root = await renderCard();

    const kav = root.root.findAllByType(KeyboardAvoidingView)[0];
    const container = kav.parent;
    expect([View, 'View']).toContain(container.type);
    expect(container.props.style.backgroundColor).toBe(light.canvas);
    expect(container.props.style.paddingBottom).toBeUndefined();
  });
});
