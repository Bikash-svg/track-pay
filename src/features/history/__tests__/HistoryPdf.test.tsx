import React from 'react';
const rtr = require('react-test-renderer');
const { act, create } = rtr;
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../../../ui/useTheme';
import { PaymentsProvider, setPaymentsSeed } from '../../../data/payments';
import { DialogProvider } from '../../../ui/DialogProvider';
import { setStorage } from '../../../data/settings';
import HistoryScreen from '../../../../app/(tabs)/history';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///data/user/0/com.bkas.trackpay/cache/',
  writeAsStringAsync: jest.fn().mockResolvedValue(undefined),
  readAsStringAsync: jest.fn().mockResolvedValue(''),
}));

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn().mockResolvedValue({ canceled: true, assets: [] }),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  shareAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('expo-print', () => ({
  printToFileAsync: jest.fn().mockResolvedValue({ uri: 'file:///cache/statement.pdf' }),
}));

const mockPickerProps: { current: any } = { current: null };
jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const MockDateTimePicker = (props: any) => {
    mockPickerProps.current = props;
    return null;
  };
  return { __esModule: true, default: MockDateTimePicker };
});

function render(node: React.ReactNode) {
  let root: any;
  act(() => {
    root = create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 392, height: 844 },
          insets: { top: 24, right: 0, bottom: 0, left: 0 },
        }}
      >
        <ThemeProvider>
          <PaymentsProvider>
            <DialogProvider>{node}</DialogProvider>
          </PaymentsProvider>
        </ThemeProvider>
      </SafeAreaProvider>,
    );
  });
  return root;
}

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

beforeEach(() => {
  jest.clearAllMocks();
  mockPickerProps.current = null;
  setPaymentsSeed([]);
  setStorage({
    getItem: jest.fn().mockResolvedValue(null),
    setItem: jest.fn().mockResolvedValue(undefined),
    removeItem: jest.fn().mockResolvedValue(undefined),
  });
});

describe('History PDF export', () => {
  it('the Export dialog PDF choice opens the same native month picker', () => {
    const root = render(<HistoryScreen />);

    pressButton(root, 'Export data');
    expect(mockPickerProps.current).toBeNull();

    pressButton(root, 'Monthly PDF statement');

    expect(mockPickerProps.current).not.toBeNull();
    expect(mockPickerProps.current.mode).toBe('date');
  });
});
