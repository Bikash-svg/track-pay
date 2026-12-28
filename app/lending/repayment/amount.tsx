import { useEffect, useState } from 'react';
import { ToastAndroid, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { AmountStep } from '../../../src/features/payment/AmountStep';
import { useTheme } from '../../../src/ui/useTheme';
import { copy } from '../../../src/ui/copy';
import {
  loadLendings,
  recordBorrowerRepayment,
  type LendingRecord,
} from '../../../src/data/lending';
import { groupLendings, pendingPaise } from '../../../src/domain/lending';

export default function RecordRepaymentAmountPage() {
  const { tokens } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ name?: string | string[] }>();
  const raw = Array.isArray(params.name) ? params.name[0] : params.name ?? '';
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }
  const [records, setRecords] = useState<readonly LendingRecord[] | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    const targetKey = decoded.trim().toLowerCase();
    void loadLendings()
      .then((rows) => {
        if (cancelled) return;
        const group = groupLendings(rows).find(
          (g) => g.borrowerName.trim().toLowerCase() === targetKey,
        );
        if (!group) {
          router.back();
          return;
        }
        setRecords(group.records);
      })
      .catch(() => {
        if (!cancelled) router.back();
      });
    return () => {
      cancelled = true;
    };
  }, [decoded]);

  if (records === null) return null;

  const totalPending = records.reduce(
    (sum, record) => sum + pendingPaise(record),
    0,
  );

  const handleAdd = async (paise: number) => {
    if (paise <= 0 || paise > totalPending) {
      ToastAndroid.show(copy.lending.repayInvalid, ToastAndroid.SHORT);
      return;
    }
    try {
      await recordBorrowerRepayment(records, paise);
      router.back();
    } catch (e) {
      ToastAndroid.show(
        e instanceof Error ? e.message : copy.lending.repayInvalid,
        ToastAndroid.SHORT,
      );
    }
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: tokens.canvas,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
      }}
    >
      <AmountStep
        initialAmountPaise={null}
        title={copy.lending.addPaidAmount}
        onClose={() => router.back()}
        onAdd={handleAdd}
      />
    </View>
  );
}
