import { type PendingItem } from '../../../data/pendingItems';
import { loadAll, updateOne } from '../../../data/pendingItems';
import { recognizeImageWithMeta } from '../../../ocr/paddleOcr';
import { extractFromLines } from '../../../domain/receipt/extractFromLines';
import { postBatchNotification } from '../../../notifications/receipt';
import { startBatch, scanOne, scanIds } from '../scanEngine';

// Hoisted mocks - MUST be at top level
jest.mock('../../../data/pendingItems', () => ({
  loadAll: jest.fn(),
  updateOne: jest.fn(),
}));

jest.mock('../../../ocr/paddleOcr', () => ({
  recognizeImageWithMeta: jest.fn(),
}));

jest.mock('../../../domain/receipt/extractFromLines', () => ({
  extractFromLines: jest.fn(),
}));

jest.mock('../../../notifications/receipt', () => ({
  ensureReceiptChannel: jest.fn().mockResolvedValue(undefined),
  postBatchNotification: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('react-native-notify-kit', () => {
  const mockNotifee = {
    createChannel: jest.fn().mockResolvedValue(undefined),
    displayNotification: jest.fn().mockResolvedValue(undefined),
    cancelNotification: jest.fn().mockResolvedValue(undefined),
  };
  return {
    __esModule: true,
    default: mockNotifee,
    AndroidImportance: { DEFAULT: 3, HIGH: 4 },
    EventType: {},
    Notification: {},
  };
});

const mockLoadAll = loadAll as jest.Mock;
const mockUpdateOne = updateOne as jest.Mock;
const mockRecognize = recognizeImageWithMeta as jest.Mock;
const mockExtract = extractFromLines as jest.Mock;
const mockPostBatch = postBatchNotification as jest.Mock;
const mockNotifee = jest.requireMock('react-native-notify-kit').default;

describe('scanEngine', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const mockUnscanned: PendingItem[] = [
    { id: '1', imagePath: 'file:///pending/1.jpg', originalName: 'a.jpg', capturedAt: 1, status: 'unscanned', scanResult: null, error: null, paymentId: null },
    { id: '2', imagePath: 'file:///pending/2.jpg', originalName: 'b.jpg', capturedAt: 2, status: 'unscanned', scanResult: null, error: null, paymentId: null },
  ];

  const mockOcrResult = {
    lines: [{ text: '₹ 100.00', confidence: 0.9, box: { x: 0, y: 0, width: 100, height: 20 } }],
    imageWidth: 1080,
    imageHeight: 1920,
  };

  const mockSuccessResult = {
    amountPaise: 10000,
    payeeName: 'Test Payee',
    paidAt: new Date(),
    duplicateOfPaymentId: undefined,
  };

  const mockScanned: PendingItem[] = [
    { id: '1', imagePath: 'file:///pending/1.jpg', originalName: 'a.jpg', capturedAt: 1, status: 'scanned', scanResult: mockSuccessResult as any, error: null, paymentId: null },
    { id: '2', imagePath: 'file:///pending/2.jpg', originalName: 'b.jpg', capturedAt: 2, status: 'scanned', scanResult: mockSuccessResult as any, error: null, paymentId: null },
  ];

  const mockRefusalResult = {
    refusal: 'no_amount' as const,
  };

  it('startBatch: success path → sets scanned with scanResult', async () => {
    mockLoadAll.mockResolvedValueOnce(mockUnscanned).mockResolvedValue(mockScanned);
    mockRecognize.mockResolvedValue(mockOcrResult);
    mockExtract.mockReturnValue(mockSuccessResult);

    await startBatch();

    expect(mockUpdateOne).toHaveBeenCalledTimes(4); // 2 items × (scanning + scanned)
    expect(mockUpdateOne).toHaveBeenCalledWith('1', expect.objectContaining({ status: 'scanning' }));
    expect(mockUpdateOne).toHaveBeenCalledWith('1', expect.objectContaining({ status: 'scanned', scanResult: expect.any(Object) }));
    expect(mockUpdateOne).toHaveBeenCalledWith('2', expect.objectContaining({ status: 'scanning' }));
    expect(mockUpdateOne).toHaveBeenCalledWith('2', expect.objectContaining({ status: 'scanned', scanResult: expect.any(Object) }));
    expect(mockPostBatch).toHaveBeenCalledWith(2);
  });

  it('startBatch: dismisses the scan progress notices and keeps one batch notice', async () => {
    mockLoadAll.mockResolvedValueOnce(mockUnscanned).mockResolvedValue(mockScanned);
    mockRecognize.mockResolvedValue(mockOcrResult);
    mockExtract.mockReturnValue(mockSuccessResult);

    await startBatch();

    expect(mockNotifee.cancelNotification).toHaveBeenCalledWith('scan-begin');
    expect(mockNotifee.cancelNotification).toHaveBeenCalledWith('scan-complete');
    expect(mockPostBatch).toHaveBeenCalledTimes(1);
    expect(mockPostBatch).toHaveBeenCalledWith(2);
  });

  it('startBatch: refusal path → sets error with refusal reason', async () => {
    mockLoadAll.mockResolvedValue([mockUnscanned[0]]);
    mockRecognize.mockResolvedValue(mockOcrResult);
    mockExtract.mockReturnValue(mockRefusalResult);

    await startBatch();

    expect(mockUpdateOne).toHaveBeenCalledWith('1', expect.objectContaining({ status: 'error', error: expect.any(String) }));
  });

  it('startBatch: exception path → sets error with message', async () => {
    mockLoadAll.mockResolvedValue([mockUnscanned[0]]);
    mockRecognize.mockRejectedValue(new Error('OCR crash'));

    await startBatch();

    expect(mockUpdateOne).toHaveBeenCalledWith('1', expect.objectContaining({ status: 'error', error: 'OCR crash' }));
  });

  it('scanOne: single item success', async () => {
    mockLoadAll.mockResolvedValue(mockUnscanned);
    mockRecognize.mockResolvedValue(mockOcrResult);
    mockExtract.mockReturnValue(mockSuccessResult);

    await scanOne('1');

    expect(mockUpdateOne).toHaveBeenCalledWith('1', expect.objectContaining({ status: 'scanning' }));
    expect(mockUpdateOne).toHaveBeenCalledWith('1', expect.objectContaining({ status: 'scanned', scanResult: expect.any(Object) }));
  });

  it('scanOne: dismisses the scan progress notices when the single scan ends', async () => {
    mockLoadAll.mockResolvedValue(mockUnscanned);
    mockRecognize.mockResolvedValue(mockOcrResult);
    mockExtract.mockReturnValue(mockSuccessResult);

    await scanOne('1');

    expect(mockNotifee.cancelNotification).toHaveBeenCalledWith('scan-begin');
    expect(mockNotifee.cancelNotification).toHaveBeenCalledWith('scan-complete');
  });

  it('startBatch: persists after each item (mid-scan kill simulation)', async () => {
    mockLoadAll.mockResolvedValue(mockUnscanned);
    mockRecognize.mockResolvedValue(mockOcrResult);
    mockExtract.mockReturnValue(mockSuccessResult);

    await startBatch();

    const calls = mockUpdateOne.mock.calls;
    expect(calls[0][1]).toEqual(expect.objectContaining({ status: 'scanning' }));
    expect(calls[1][1]).toEqual(expect.objectContaining({ status: 'scanned' }));
    expect(calls[2][1]).toEqual(expect.objectContaining({ status: 'scanning' }));
    expect(calls[3][1]).toEqual(expect.objectContaining({ status: 'scanned' }));
  });

  it('scanIds: scans only the selected unscanned rows, in id order', async () => {
    const rows: PendingItem[] = [
      { ...mockUnscanned[0], id: '1' },
      { ...mockUnscanned[1], id: '2' },
      { ...mockUnscanned[1], id: '3' },
    ];
    const scannedRows: PendingItem[] = rows.map((row) => ({
      ...row,
      status: 'scanned',
      scanResult: mockSuccessResult as any,
    }));
    mockLoadAll.mockResolvedValueOnce(rows).mockResolvedValue(scannedRows);
    mockRecognize.mockResolvedValue(mockOcrResult);
    mockExtract.mockReturnValue(mockSuccessResult);
    const progress: Array<[number, number]> = [];

    await scanIds(['1', '3'], (current, total) => progress.push([current, total]));

    expect(mockUpdateOne).toHaveBeenCalledTimes(4);
    expect(mockUpdateOne.mock.calls.map((call) => call[0])).toEqual([
      '1',
      '1',
      '3',
      '3',
    ]);
    expect(progress).toEqual([
      [0, 2],
      [1, 2],
      [2, 2],
    ]);
    expect(mockPostBatch).toHaveBeenCalledTimes(1);
    expect(mockPostBatch).toHaveBeenCalledWith(2);
    expect(mockNotifee.cancelNotification).toHaveBeenCalledWith('scan-begin');
    expect(mockNotifee.cancelNotification).toHaveBeenCalledWith('scan-complete');
  });

  it('scanIds: ignores selected rows that are scanned, error or verified', async () => {
    const rows: PendingItem[] = [
      { ...mockUnscanned[0], id: '1', status: 'unscanned' },
      { ...mockUnscanned[1], id: '2', status: 'scanned' },
      { ...mockUnscanned[1], id: '3', status: 'error' },
      { ...mockUnscanned[1], id: '4', status: 'verified' },
    ];
    mockLoadAll.mockResolvedValueOnce(rows).mockResolvedValue([
      { ...rows[0], status: 'scanned', scanResult: mockSuccessResult as any },
      rows[1],
      rows[2],
      rows[3],
    ]);
    mockRecognize.mockResolvedValue(mockOcrResult);
    mockExtract.mockReturnValue(mockSuccessResult);
    const progress: Array<[number, number]> = [];

    await scanIds(['1', '2', '3', '4'], (current, total) =>
      progress.push([current, total]),
    );

    expect(mockUpdateOne).toHaveBeenCalledTimes(2);
    expect(mockUpdateOne.mock.calls.every((call) => call[0] === '1')).toBe(true);
    expect(progress).toEqual([
      [0, 1],
      [1, 1],
    ]);
    expect(mockPostBatch).toHaveBeenCalledWith(1);
  });

  it('scanIds: posts nothing when no selected row is unscanned', async () => {
    const rows: PendingItem[] = [
      { ...mockUnscanned[0], id: '2', status: 'scanned' },
    ];
    mockLoadAll.mockResolvedValue(rows);

    await scanIds(['2']);

    expect(mockUpdateOne).not.toHaveBeenCalled();
    expect(mockPostBatch).not.toHaveBeenCalled();
    expect(mockNotifee.displayNotification).not.toHaveBeenCalled();
    expect(mockNotifee.cancelNotification).not.toHaveBeenCalled();
  });
});
