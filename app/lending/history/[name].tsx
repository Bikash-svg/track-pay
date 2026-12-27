import { useLocalSearchParams } from 'expo-router';
import { Screen } from '../../../src/ui/Screen';
import { LendingHistory } from '../../../src/features/lending/LendingHistory';

export default function LendingHistoryScreen() {
  const params = useLocalSearchParams<{ name?: string | string[] }>();
  const raw = Array.isArray(params.name) ? params.name[0] : params.name ?? '';
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }
  return (
    <Screen>
      <LendingHistory name={decoded} />
    </Screen>
  );
}
