import type { ViewStyle } from 'react-native';
import React from 'react';
import { View } from 'react-native';
import { useTheme } from './useTheme';
import { hardShadow } from './shadow';
import { borderWidth, radii, spacing } from './theme';

interface FolderCardProps {
  readonly tabColor: string;
  readonly children: React.ReactNode;
  readonly style?: ViewStyle;
  readonly tabWidth?: number;
}

// Folder-tabbed neo-brutalist card (DESIGN-STITCH.md §4.2). The tab sits flush
// on the top edge of the card; the body is the same surface as Card.
export function FolderCard({ tabColor, children, style, tabWidth = 96 }: FolderCardProps) {
  const { tokens } = useTheme();
  return (
    <View style={style}>
      <View
        style={{
          width: tabWidth,
          height: 12,
          marginLeft: spacing.lg,
          backgroundColor: tabColor,
          borderColor: tokens.border,
          borderWidth: borderWidth.thick,
          borderBottomWidth: 0,
          borderTopLeftRadius: radii.sm,
          borderTopRightRadius: radii.sm,
        }}
      />
      <View
        style={[
          {
            backgroundColor: tokens.card,
            borderColor: tokens.border,
            borderWidth: borderWidth.thick,
            borderRadius: radii.md,
            padding: spacing.lg,
          },
          hardShadow(tokens.shadow),
        ]}
      >
        {children}
      </View>
    </View>
  );
}
