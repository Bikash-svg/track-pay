import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { loadLendings, type LendingRecord } from '../../src/data/lending';
import { groupLendings } from '../../src/domain/lending';
import { RecordRepaymentScreen } from '../../src/features/lending/RecordRepaymentScreen';

export default function RecordRepaymentPage() {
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
  return <RecordRepaymentScreen name={decoded} initialRecords={records} />;
}
