import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { Alert, Linking } from 'react-native';
import { ThemeProvider } from '../../../ui/useTheme';
import { DataSection } from '../DataSection';
import { setStorage, getLastExport } from '../../../data/settings';
import { setPaymentsSeed, PaymentsProvider, type Payment } from '../../../data/payments';
import { monthlyTotal } from '../../../domain/analytics';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';

// Mock expo-file-system/legacy
jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///data/user/0/com.bkas.trackpay/cache/',
  writeAsStringAsync: jest.fn().mockResolvedValue(undefined),
  readAsStringAsync: jest.fn().mockResolvedValue(''),
}));

// Mock expo-document-picker
jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn().mockResolvedValue({ canceled: true, assets: [] }),
}));

// Mock expo-sharing (backup + PDF share sheet)
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  shareAsync: jest.fn().mockResolvedValue(undefined),
}));

// Mock expo-print (PDF file generation)
jest.mock('expo-print', () => ({
  printToFileAsync: jest
    .fn()
    .mockResolvedValue({ uri: 'file:///data/user/0/com.bkas.trackpay/cache/statement.pdf' }),
}));

// Record the props the native date picker receives so tests can drive it.
const mockPickerProps: { current: any } = { current: null };
jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const MockDateTimePicker = (props: any) => {
    mockPickerProps.current = props;
    return null;
  };
  return { __esModule: true, default: MockDateTimePicker };
});

// Mock async-storage (used by payments.tsx)
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

function makeStorage() {
  const store: Record<string, string> = {};
  return {
    getItem: async (key: string) => store[key] ?? null,
    setItem: async (key: string, value: string) => { store[key] = value; },
    removeItem: async (key: string) => { delete store[key]; },
  };
}

function render(node: React.ReactNode) {
  let root: any;
  act(() => {
    root = create(
      <ThemeProvider>
        <PaymentsProvider>{node}</PaymentsProvider>
      </ThemeProvider>
    );
  });
  return root;
}

function allText(root: any): string {
  return root.root
    .findAll(
      (node: any) => typeof node.type === 'string' && node.type === 'Text',
      { deep: true },
    )
    .map((node: any) =>
      Array.isArray(node.props.children)
        ? node.props.children.join('')
        : String(node.props.children ?? ''),
    )
    .join(' | ');
}

function makePayment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: '1',
    amountPaise: 10000,
    payeeName: 'Alice',
    payeeVpa: null,
    label: null,
    category: 'Food',
    status: 'success',
    source: 'manual',
    reviewed: true,
    createdAt: new Date(2026, 9, 5, 10, 0).getTime(),
    paidAt: null,
    upiRef: null,
    ...overrides,
  };
}

function amountText(paise: number): string {
  return (paise / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// Presses the export button by its label text.
function pressButton(root: any, label: string) {
  const button = root.root.find(
    (node: any) =>
      typeof node.props?.onPress === 'function' &&
      typeof node.props?.children === 'string' &&
      node.props.children === label,
  );
  act(() => {
    button.props.onPress();
  });
}

// Runs the confirm action from the most recent Alert.alert call.
async function runAlertAction(alertMock: jest.Mock, text: string) {
  const buttons = alertMock.mock.calls[0][2] as Array<{
    text: string;
    onPress?: () => Promise<void>;
  }>;
  const action = buttons.find((b) => b.text === text);
  await act(async () => {
    await action?.onPress?.();
  });
}

describe('DataSection', () => {
  beforeEach(() => {
    setStorage(makeStorage());
    setPaymentsSeed([]);
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders Export, Import and PDF buttons', () => {
    const root = render(<DataSection />);
    const text = allText(root);
    expect(text).toContain('Export data');
    expect(text).toContain('Import data');
    expect(text).toContain('Monthly PDF statement');
  });

  it('renders last export time', () => {
    const root = render(<DataSection />);
    const text = allText(root);
    expect(text).toContain('Last export:');
    expect(text).toContain('Never');
  });

  it('export shows warning dialog', () => {
    const root = render(<DataSection />);
    const exportBtn = root.root.find(
      (node: any) =>
        typeof node.props?.onPress === 'function' &&
        typeof node.props?.children === 'string' &&
        node.props.children === 'Export data',
    );
    act(() => { exportBtn.props.onPress(); });
    const alertMock = Alert.alert as jest.Mock;
    expect(alertMock).toHaveBeenCalled();
    const [title, message] = alertMock.mock.calls[0];
    expect(title).toContain('Export data');
    expect(message).toContain('not encrypted');
  });

  it('import with invalid file shows error', async () => {
    (DocumentPicker.getDocumentAsync as any).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///invalid.json' }],
    });
    (FileSystem.readAsStringAsync as any).mockResolvedValueOnce('not valid json');

    const root = render(<DataSection />);
    const importBtn = root.root.find(
      (node: any) =>
        typeof node.props?.onPress === 'function' &&
        typeof node.props?.children === 'string' &&
        node.props.children === 'Import data',
    );
    act(() => { importBtn.props.onPress(); });

    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });

    const alertMock = Alert.alert as jest.Mock;
    expect(alertMock).toHaveBeenCalledWith(
      'Error',
      'This file could not be read. Nothing was changed.',
    );
  });

  it('import with newer schema version is refused', async () => {
    (DocumentPicker.getDocumentAsync as any).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///newer.json' }],
    });
    (FileSystem.readAsStringAsync as any).mockResolvedValueOnce(
      JSON.stringify({ version: 999, payments: [], exportedAt: Date.now() }),
    );

    const root = render(<DataSection />);
    const importBtn = root.root.find(
      (node: any) =>
        typeof node.props?.onPress === 'function' &&
        typeof node.props?.children === 'string' &&
        node.props.children === 'Import data',
    );
    act(() => { importBtn.props.onPress(); });

    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });

    const alertMock = Alert.alert as jest.Mock;
    expect(alertMock).toHaveBeenCalledWith(
      'Error',
      'This file is from a newer version of Track Pay',
    );
  });

  it('backup shares the JSON file with the share sheet and records the export', async () => {
    const root = render(<DataSection />);
    pressButton(root, 'Export data');

    const alertMock = Alert.alert as jest.Mock;
    expect(alertMock).toHaveBeenCalled();
    await runAlertAction(alertMock, 'Export');

    expect(FileSystem.writeAsStringAsync).toHaveBeenCalled();
    expect(Sharing.shareAsync).toHaveBeenCalledWith(
      expect.stringContaining('trackpay-backup.json'),
      expect.objectContaining({ mimeType: 'application/json' }),
    );
    expect(await getLastExport()).not.toBeNull();
  });

  it('backup falls back to Linking.openURL when sharing is unavailable', async () => {
    (Sharing.isAvailableAsync as jest.Mock).mockResolvedValueOnce(false);
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true as any);

    const root = render(<DataSection />);
    pressButton(root, 'Export data');
    await runAlertAction(Alert.alert as jest.Mock, 'Export');

    expect(openURL).toHaveBeenCalledWith(
      expect.stringContaining('trackpay-backup.json'),
    );
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
    expect(await getLastExport()).not.toBeNull();
  });

  it('does not record the export when writing the backup fails', async () => {
    (FileSystem.writeAsStringAsync as jest.Mock).mockRejectedValueOnce(
      new Error('no space'),
    );

    const root = render(<DataSection />);
    pressButton(root, 'Export data');
    await runAlertAction(Alert.alert as jest.Mock, 'Export');

    expect(Alert.alert).toHaveBeenCalledWith('Error', 'Export failed.');
    expect(await getLastExport()).toBeNull();
  });

  it('the PDF button opens the native month picker', async () => {
    const root = render(<DataSection />);
    expect(mockPickerProps.current).toBeNull();

    pressButton(root, 'Monthly PDF statement');

    expect(mockPickerProps.current).not.toBeNull();
    expect(mockPickerProps.current.mode).toBe('date');
  });

  it('choosing a PDF month builds a statement, prints it and shares the PDF', async () => {
    const payments = [
      makePayment({ id: 'a', amountPaise: 10000, createdAt: new Date(2026, 9, 5).getTime() }),
      makePayment({ id: 'b', amountPaise: 20000, createdAt: new Date(2026, 9, 20).getTime() }),
    ];
    setPaymentsSeed(payments);

    const root = render(<DataSection />);
    pressButton(root, 'Monthly PDF statement');

    const chosen = new Date(2026, 9, 15);
    await act(async () => {
      await mockPickerProps.current.onChange(
        { type: 'set', nativeEvent: { timestamp: chosen.getTime(), utcOffset: 0 } },
        chosen,
      );
    });

    expect(Print.printToFileAsync).toHaveBeenCalledTimes(1);
    const html = (Print.printToFileAsync as jest.Mock).mock.calls[0][0].html as string;
    expect(html).toContain('October 2026');
    // EVALS D5: the statement total equals the Analytics total for that month.
    expect(html).toContain(amountText(monthlyTotal(payments, 2026, 9)));
    expect(Sharing.shareAsync).toHaveBeenCalledWith(
      'file:///data/user/0/com.bkas.trackpay/cache/statement.pdf',
      { mimeType: 'application/pdf' },
    );
  });

  it('a dismissed PDF picker does nothing', async () => {
    const root = render(<DataSection />);
    pressButton(root, 'Monthly PDF statement');

    await act(async () => {
      await mockPickerProps.current.onChange(
        { type: 'dismissed', nativeEvent: { timestamp: 0, utcOffset: 0 } },
        undefined,
      );
    });

    expect(Print.printToFileAsync).not.toHaveBeenCalled();
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
  });
});
