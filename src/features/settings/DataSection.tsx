import { useState, useEffect } from 'react';
import { Alert, Linking, View } from 'react-native';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import * as FileSystem from 'expo-file-system/legacy';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { Text, Button, Card, copy } from '../../ui';
import { useTheme } from '../../ui/useTheme';
import { layout, spacing, typeScale } from '../../ui/theme';
import { usePayments } from '../../data/payments';
import { setLastExport, getLastExport } from '../../data/settings';
import { buildStatementHtml } from '../../domain/statementHtml';

const CURRENT_SCHEMA_VERSION = 1;

export interface StoredPayment {
  readonly id: string;
  readonly amountPaise: number;
  readonly payeeName: string;
  readonly payeeVpa: string | null;
  readonly label: string | null;
  readonly category: string;
  readonly status: string;
  readonly source: string;
  readonly reviewed: boolean;
  readonly createdAt: number;
  readonly paidAt: number | null;
  readonly upiRef: string | null;
  readonly direction?: 'spend' | 'received';
}

export interface StoredExport {
  readonly version: number;
  readonly payments: StoredPayment[];
  readonly exportedAt: number;
}

export interface DataActions {
  readonly handleExportBackup: () => Promise<void>;
  readonly handleImport: () => Promise<void>;
  readonly handlePdfStatement: () => Promise<void>;
  // Native month picker shared by Settings and the History export dialog.
  readonly pdfPickerVisible: boolean;
  readonly onPdfDateChange: (
    event: DateTimePickerEvent,
    date?: Date,
  ) => Promise<void>;
  readonly onPdfPickerClose: () => void;
}

export interface PdfMonthPickerProps {
  readonly visible: boolean;
  readonly onDateChange: (event: DateTimePickerEvent, date?: Date) => void;
}

// The one month picker both screens render. It holds no state of its own: the
// owning useDataActions() instance supplies visibility and the change handler,
// so History's Export dialog drives the exact same picker as Settings.
export function PdfMonthPicker({ visible, onDateChange }: PdfMonthPickerProps) {
  if (!visible) return null;
  return (
    <DateTimePicker
      value={new Date()}
      mode="date"
      display="default"
      onChange={onDateChange}
    />
  );
}

// Hook that encapsulates all data export/import logic. Can be used by
// both DataSection (Settings) and history.tsx (Export dialog).
export function useDataActions(): DataActions {
  const { payments, addPayment, deletePayment } = usePayments();
  const [pdfPickerVisible, setPdfPickerVisible] = useState(false);

  const handleExportBackup = async () => {
    Alert.alert(
      copy.exportDataWarningTitle,
      copy.exportDataWarningMessage,
      [
        { text: copy.cancel, style: 'cancel' },
        {
          text: copy.export,
          onPress: async () => {
            const data: StoredExport = {
              version: CURRENT_SCHEMA_VERSION,
              payments: payments.map((p) => ({
                ...p,
                direction: p.direction === 'received' ? 'received' : 'spend',
              })) as unknown as StoredPayment[],
              exportedAt: Date.now(),
            };
            const json = JSON.stringify(data, null, 2);
            const fileUri = FileSystem.cacheDirectory + 'trackpay-backup.json';
            try {
              await FileSystem.writeAsStringAsync(fileUri, json);
              // Prefer the native share sheet so the user can send the file
              // where they want. Only record the export once it succeeded.
              if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(fileUri, {
                  mimeType: 'application/json',
                  dialogTitle: copy.exportDataWarningTitle,
                });
              } else {
                await Linking.openURL(fileUri);
              }
              await setLastExport(Date.now());
            } catch {
              Alert.alert(copy.error, copy.exportFailed);
            }
          },
        },
      ]
    );
  };

  const handleImport = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/json',
    });
    if (result.canceled || !result.assets[0]) return;

    const uri = result.assets[0].uri;
    let raw: string;
    try {
      raw = await FileSystem.readAsStringAsync(uri);
    } catch {
      Alert.alert(copy.error, copy.importInvalidFile);
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      Alert.alert(copy.error, copy.importInvalidFile);
      return;
    }

    // Validate structure
    const exportData = parsed as StoredExport | null;
    if (
      !exportData ||
      typeof exportData.version !== 'number' ||
      !Array.isArray(exportData.payments)
    ) {
      Alert.alert(copy.error, copy.importInvalidFile);
      return;
    }

    // Version check (D2)
    if (exportData.version > CURRENT_SCHEMA_VERSION) {
      Alert.alert(copy.error, copy.importNewerVersion);
      return;
    }

    // Validate each payment (D3)
    const validPayments: StoredPayment[] = [];
    for (const p of exportData.payments) {
      if (
        typeof p.id !== 'string' ||
        typeof p.amountPaise !== 'number' ||
        typeof p.payeeName !== 'string' ||
        typeof p.category !== 'string' ||
        typeof p.status !== 'string' ||
        typeof p.source !== 'string' ||
        typeof p.reviewed !== 'boolean' ||
        typeof p.createdAt !== 'number' ||
        (p.direction !== undefined &&
          p.direction !== 'spend' &&
          p.direction !== 'received')
      ) {
        Alert.alert(copy.error, copy.importInvalidFile);
        return;
      }
      validPayments.push({
        ...p,
        direction: p.direction === 'received' ? 'received' : 'spend',
      });
    }

    // Ask merge vs replace
    Alert.alert(
      copy.importTitle,
      copy.importQuestion.replace('{n}', String(validPayments.length)),
      [
        { text: copy.cancel, style: 'cancel' },
        {
          text: copy.importMerge,
          onPress: async () => handleMerge(validPayments),
        },
        {
          text: copy.importReplace,
          onPress: async () => handleReplace(validPayments),
        },
      ]
    );
  };

  const handleMerge = async (paymentsToImport: StoredPayment[]) => {
    const existingIds = new Set(payments.map((p) => p.id));
    const existingUpiRefs = new Set(
      payments
        .filter((p) => p.upiRef)
        .map((p) => p.upiRef)
    );
    let imported = 0;
    let skipped = 0;

    for (const p of paymentsToImport) {
      const isDuplicate =
        existingIds.has(p.id) || (p.upiRef && existingUpiRefs.has(p.upiRef));
      if (isDuplicate) {
        skipped++;
        continue;
      }
      await addPayment({
        amountPaise: p.amountPaise,
        payeeName: p.payeeName,
        label: p.label ?? null,
        category: p.category as any,
        createdAt: new Date(p.createdAt),
        paidAt: p.paidAt ? new Date(p.paidAt) : null,
        upiRef: p.upiRef ?? null,
        direction: p.direction === 'received' ? 'received' : 'spend',
        source: p.source as any,
        reviewed: p.reviewed,
      });
      imported++;
    }

    Alert.alert(
      copy.importDoneTitle,
      copy.importDoneMessage
        .replace('{imported}', String(imported))
        .replace('{skipped}', String(skipped)),
      [{ text: copy.close }]
    );
  };

  const handleReplace = async (paymentsToImport: StoredPayment[]) => {
    // Delete all existing payments one by one
    const existingIds = payments.map((p) => p.id);
    for (const id of existingIds) {
      await deletePayment(id);
    }

    let imported = 0;
    for (const p of paymentsToImport) {
      await addPayment({
        amountPaise: p.amountPaise,
        payeeName: p.payeeName,
        label: p.label ?? null,
        category: p.category as any,
        createdAt: new Date(p.createdAt),
        paidAt: p.paidAt ? new Date(p.paidAt) : null,
        upiRef: p.upiRef ?? null,
        direction: p.direction === 'received' ? 'received' : 'spend',
        source: p.source as any,
        reviewed: p.reviewed,
      });
      imported++;
    }

    Alert.alert(
      copy.importDoneTitle,
      copy.importDoneMessage
        .replace('{imported}', String(imported))
        .replace('{skipped}', '0'),
      [{ text: copy.close }]
    );
  };

  const handlePdfStatement = async () => {
    setPdfPickerVisible(true);
  };

  const onPdfPickerClose = () => {
    setPdfPickerVisible(false);
  };

  const onPdfDateChange = async (
    event: DateTimePickerEvent,
    date?: Date,
  ) => {
    setPdfPickerVisible(false);
    if (event.type !== 'set' || !date) return;

    const year = date.getFullYear();
    const month = date.getMonth();
    try {
      // EVALS D5: buildStatementHtml uses monthlyTotal, so this total matches
      // the Analytics screen for the same month.
      const html = buildStatementHtml(payments, year, month);
      // printToFileAsync (not printAsync) is the API that yields a PDF file
      // URI we can hand to the share sheet.
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
      } else {
        await Linking.openURL(uri);
      }
    } catch {
      Alert.alert(copy.error, copy.exportFailed);
    }
  };

  return {
    handleExportBackup,
    handleImport,
    handlePdfStatement,
    pdfPickerVisible,
    onPdfDateChange,
    onPdfPickerClose,
  };
}

export function DataSection() {
  const { tokens } = useTheme();
  const {
    handleExportBackup,
    handleImport,
    handlePdfStatement,
    pdfPickerVisible,
    onPdfDateChange,
  } = useDataActions();
  const [lastExport, setLastExportState] = useState<number | null>(null);

  useEffect(() => {
    const load = async () => {
      const ts = await getLastExport();
      setLastExportState(ts);
    };
    void load();
  }, []);

  const lastExportText = lastExport
    ? new Date(lastExport).toLocaleString()
    : copy.lastExportNever;

  return (
    <Card>
      <View style={{ gap: spacing.md }}>
        <Text style={{ fontFamily: tokens.fontHeading, fontSize: typeScale.titleMd.fontSize, lineHeight: typeScale.titleMd.lineHeight }}>
          {copy.dataAndBackup}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          <Button onPress={handleExportBackup} accessibilityLabel="Export data" style={{ flex: 1, minHeight: layout.minTarget }}>
            {copy.exportAction}
          </Button>
          <Button variant="secondary" onPress={handleImport} accessibilityLabel="Import data" style={{ flex: 1, minHeight: layout.minTarget }}>
            {copy.importAction}
          </Button>
          <Button variant="secondary" onPress={handlePdfStatement} accessibilityLabel="PDF statement" style={{ flex: 1, minHeight: layout.minTarget }}>
            {copy.pdfAction}
          </Button>
        </View>
        <PdfMonthPicker
          visible={pdfPickerVisible}
          onDateChange={onPdfDateChange}
        />
        <Text variant="muted">
          {copy.lastDate(lastExportText)}
        </Text>
      </View>
    </Card>
  );
}
