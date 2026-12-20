import { useCallback, useContext, useState } from 'react';
import { Alert, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Download, ReceiptText, Search } from 'lucide-react-native';
import { Screen } from '../../src/ui/Screen';
import { Text } from '../../src/ui/Text';
import { Field } from '../../src/ui/Field';
import { Button } from '../../src/ui/Button';
import { copy } from '../../src/ui/copy';
import { useTheme } from '../../src/ui/useTheme';
import { borderWidth, iconSize, layout, radii, spacing, typeScale } from '../../src/ui/theme';
import { useDialog } from '../../src/ui/DialogProvider';
import { usePayments, type Payment } from '../../src/data/payments';
import { router, useFocusEffect } from 'expo-router';
import { NavigationContext } from '@react-navigation/native';
import { groupByMonth } from '../../src/features/history/groupByMonth';
import { groupLendingsByMonth } from '../../src/features/history/groupLendingsByMonth';
import { searchPayments } from '../../src/features/history/searchPayments';
import { filterPayments } from '../../src/features/history/filterPayments';
import { ExportChoices } from '../../src/features/history/ExportChoices';
import { MonthGroup } from '../../src/features/history/MonthGroup';
import { useDataActions, PdfMonthPicker } from '../../src/features/settings/DataSection';
import { PaymentFormDialog } from '../../src/ui/PaymentFormDialog';
import { loadLendings, type LendingRecord } from '../../src/data/lending';

// Parses a plain YYYY-MM-DD field into a local calendar date. An invalid or
// partial value is ignored (null) rather than throwing, so results update as
// the user types. "To" uses the end of the day so the range includes it.
function parseDateInput(value: string, endOfDay: boolean): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = endOfDay
    ? new Date(year, month, day, 23, 59, 59, 999)
    : new Date(year, month, day, 0, 0, 0, 0);
  // Reject impossible dates such as 2026-02-30.
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

// expo-router's useFocusEffect needs a navigation container. The app always
// has one; older History tests render the screen without a navigator, so the
// subscription lives in a child that is only mounted when a navigation context
// exists. Without one the lending rows simply stay unloaded.
function FocusReload({ reload }: { readonly reload: () => void | (() => void) }) {
  useFocusEffect(reload);
  return null;
}

export default function HistoryScreen() {
  const { payments, updatePayment, deletePayment } = usePayments();
  const { tokens } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const podStacked = windowWidth < 360;
  const { open, close } = useDialog();
  const {
    handleExportBackup,
    handlePdfStatement,
    pdfPickerVisible,
    onPdfDateChange,
  } = useDataActions();
  const [query, setQuery] = useState('');
  const [fromText, setFromText] = useState('');
  const [toText, setToText] = useState('');
  const [lendings, setLendings] = useState<LendingRecord[] | null>(null);
  // A 6.6: selection state is owned here so the Delete selected action can
  // span month groups while each month still shows its own Select all.
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const navigation = useContext(NavigationContext);
  const now = new Date();

  const reloadLendings = useCallback(() => {
    let cancelled = false;
    void loadLendings()
      .then((rows) => {
        if (!cancelled) setLendings(rows);
      })
      .catch(() => {
        if (!cancelled) setLendings([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = filterPayments(searchPayments(payments, query), {
    from: parseDateInput(fromText, false),
    to: parseDateInput(toText, true),
  });
  const groups = groupByMonth(filtered);
  const hasQuery = query.trim().length > 0;
  const rangeIsSet = fromText.trim().length > 0 || toText.trim().length > 0;
  const hasActiveFilter = hasQuery || rangeIsSet;

  // EVALS H4: month totals ignore the search and the date range. They are
  // computed from every payment in the month, not from the filtered rows.
  const totalByMonth = new Map(
    groupByMonth(payments).map((g) => [
      `${g.year}-${g.month}`,
      g.payments
        .filter((p) => p.direction !== 'received' && p.status === 'success')
        .reduce((sum, p) => sum + p.amountPaise, 0),
    ]),
  );

  // History shows every month that has payments or lendings. Lending rows are
  // appended after the payment rows and never count toward the month spend.
  const lendingGroups = groupLendingsByMonth(lendings ?? []);
  const lendingByMonth = new Map(
    lendingGroups.map((g) => [`${g.year}-${g.month}`, g.lendings]),
  );
  const months: { year: number; month: number }[] = [];
  const seenMonths = new Set<string>();
  for (const g of groups) {
    const key = `${g.year}-${g.month}`;
    if (!seenMonths.has(key)) {
      seenMonths.add(key);
      months.push({ year: g.year, month: g.month });
    }
  }
  for (const g of lendingGroups) {
    const key = `${g.year}-${g.month}`;
    if (!seenMonths.has(key)) {
      seenMonths.add(key);
      months.push({ year: g.year, month: g.month });
    }
  }
  months.sort((a, b) => {
    if (a.year !== b.year) return b.year - a.year;
    return b.month - a.month;
  });

  const clearRange = () => {
    setFromText('');
    setToText('');
  };

  const longPressRow = (id: string) => {
    setSelecting(true);
    setSelectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleMonth = (ids: string[], select: boolean) => {
    setSelecting(true);
    setSelectedIds((prev) =>
      select
        ? Array.from(new Set([...prev, ...ids]))
        : prev.filter((id) => !ids.includes(id)),
    );
  };

  const cancelSelection = () => {
    setSelecting(false);
    setSelectedIds([]);
  };

  const deleteSelected = () => {
    const ids = [...selectedIds];
    if (ids.length === 0) return;
    Alert.alert(
      copy.historyDeleteSelectedConfirm(ids.length),
      undefined,
      [
        { text: copy.cancel, style: 'cancel' },
        {
          text: copy.delete,
          style: 'destructive',
          onPress: async () => {
            try {
              for (const id of ids) {
                await deletePayment(id);
              }
            } finally {
              cancelSelection();
            }
          },
        },
      ],
    );
  };

  // A 6.5: the edit dialog's Delete button asks before removing this payment.
  const confirmDelete = (p: Payment) => {
    Alert.alert(
      copy.pending.deletePaymentConfirm(p.payeeName),
      undefined,
      [
        { text: copy.cancel, style: 'cancel' },
        {
          text: copy.delete,
          style: 'destructive',
          onPress: async () => {
            await deletePayment(p.id);
            close();
          },
        },
      ],
    );
  };

  const openExport = () => {
    open({
      title: 'Export',
      children: (
        <ExportChoices
          onBackup={handleExportBackup}
          onPdf={handlePdfStatement}
        />
      ),
    });
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen padTop={false}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing.sm,
          marginBottom: spacing.lg,
        }}
      >
        <Text
          style={{
            fontFamily: tokens.fontDisplay,
            fontSize: typeScale.displayLgMobile.fontSize,
            lineHeight: typeScale.displayLgMobile.lineHeight,
            flexShrink: 1,
          }}
        >
          {copy.history}
        </Text>
        <Button
          variant="secondary"
          onPress={openExport}
          icon={<Download size={iconSize.md} color={tokens.text} />}
          style={{ minHeight: layout.minTarget }}
        >
          {copy.exportData}
        </Button>
      </View>
      <Field
        label={copy.historySearch}
        value={query}
        onChangeText={setQuery}
        icon={<Search size={iconSize.md} color={tokens.textMuted} />}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md }}>
        <Field
          label={copy.fromLabel}
          placeholder={copy.datePlaceholder}
          value={fromText}
          onChangeText={setFromText}
          style={{ flex: 1 }}
        />
        <Field
          label={copy.toLabel}
          placeholder={copy.datePlaceholder}
          value={toText}
          onChangeText={setToText}
          style={{ flex: 1 }}
        />
      </View>
      {rangeIsSet ? (
        <Button variant="text" onPress={clearRange} style={{ minHeight: layout.minTarget }}>
          {copy.clearFilter}
        </Button>
      ) : null}
      {groups.length === 0 && hasActiveFilter ? (
        <Text variant="muted" style={{ marginTop: spacing.lg }}>
          {copy.noPaymentsFound}
        </Text>
      ) : null}
      {groups.length === 0 && !hasActiveFilter ? (
        <View style={{ alignItems: 'center', gap: spacing.sm, marginTop: spacing.xl }}>
          <ReceiptText size={iconSize.xl} color={tokens.textMuted} />
          <Text variant="muted">{copy.noPaymentsYet}</Text>
        </View>
      ) : null}
      {navigation ? <FocusReload reload={reloadLendings} /> : null}
      {months.map(({ year, month }, i) => {
        const key = `${year}-${month}`;
        const paymentGroup = groups.find(
          (g) => g.year === year && g.month === month,
        );
        return (
          <MonthGroup
            key={key}
            year={year}
            month={month}
            payments={paymentGroup?.payments ?? []}
            lendings={lendingByMonth.get(key) ?? []}
            now={now}
            defaultOpen={i === 0}
            totalPaise={totalByMonth.get(key)}
            selecting={selecting}
            selectedIds={selectedIds}
            onLongPressRow={longPressRow}
            onToggleRow={toggleRow}
            onToggleMonth={toggleMonth}
            onRowPress={(p) => open({
              title: 'Edit Payment',
              children: (
                <PaymentFormDialog
                  mode="edit"
                  initial={p}
                  onSaved={async (input) => { await updatePayment(p.id, input); close(); }}
                  onCancel={close}
                  onDelete={() => confirmDelete(p)}
                />
              ),
            })}
            onLendingPress={() => router.push('/lending')}
          />
        );
      })}
        <PdfMonthPicker
          visible={pdfPickerVisible}
          onDateChange={onPdfDateChange}
        />
      </Screen>
      {selecting ? (
        <View
          testID="history-selection-pod"
          style={{
            position: 'absolute',
            bottom: insets.bottom + spacing.md,
            left: spacing.md,
            right: spacing.md,
            gap: spacing.sm,
            padding: spacing.md,
            backgroundColor: tokens.card,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
            borderRadius: radii.md,
          }}
        >
          <Text
            style={{
              alignSelf: 'flex-start',
              color: tokens.text,
              fontFamily: tokens.fontNumeric,
              flexShrink: 1,
            }}
          >
            {copy.historySelectedCount(selectedIds.length)}
          </Text>
          <View style={{ flexDirection: podStacked ? 'column' : 'row', gap: spacing.sm }}>
            <Button
              variant="secondary"
              onPress={cancelSelection}
              accessibilityLabel={copy.historyCancelSelection}
              style={{
                minHeight: layout.minTarget,
                ...(podStacked ? { width: '100%' } : { flex: 1 }),
              }}
            >
              {copy.historyCancelSelection}
            </Button>
            <Button
              variant="danger"
              onPress={deleteSelected}
              disabled={selectedIds.length === 0}
              accessibilityLabel={copy.historyDeleteSelected}
              style={{
                minHeight: layout.minTarget,
                backgroundColor: tokens.negative,
                ...(podStacked ? { width: '100%' } : { flex: 1 }),
              }}
            >
              {copy.historyDeleteSelected}
            </Button>
          </View>
        </View>
      ) : null}
    </View>
  );
}
