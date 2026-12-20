import { View } from 'react-native';
import { Button } from '../../ui/Button';
import { spacing } from '../../ui/theme';

interface ExportChoicesProps {
  readonly onBackup: () => void;
  readonly onPdf: () => void;
}

export function ExportChoices({ onBackup, onPdf }: ExportChoicesProps) {
  return (
    <View style={{ gap: spacing.sm, width: '100%' }}>
      <Button onPress={onBackup}>Backup file</Button>
      <Button variant="secondary" onPress={onPdf}>
        Monthly PDF statement
      </Button>
    </View>
  );
}
