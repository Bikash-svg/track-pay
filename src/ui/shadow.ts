import type { ViewStyle } from 'react-native';
import { shadowOffset } from './theme';

// Neo-brutalist hard offset shadow. iOS supports the exact 0-radius offset;
// Android's elevation renderer has no offset control, so it gets a compact
// dark elevation as the closest native approximation.
export function hardShadow(color: string, size: 'card' | 'small' = 'card'): ViewStyle {
  const offset = size === 'card' ? shadowOffset.card : shadowOffset.small;
  return {
    shadowColor: color,
    shadowOffset: { width: offset, height: offset },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: offset,
  };
}
