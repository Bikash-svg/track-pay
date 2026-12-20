// Home spend card (3.2), restyled to DESIGN-STITCH.md §5.4 (ST4).
// Keeps the real MonthStats inputs and the same no-limit branch. When a limit
// is set: % used badge, 16 px linear progress bar, and left/over text. The
// daily-allowance line is not part of the Stitch Home; the value still comes
// from computeMonthStats and is used by other screens.
import React from 'react';
import { View } from 'react-native';
import { Money, formatMoney } from './Money';
import { Text } from './Text';
import { FolderCard } from './FolderCard';
import { barColour } from './barColour';
import { useTheme } from './useTheme';
import type { MonthStats } from '../domain/monthStats';
import { copy } from './copy';
import { borderWidth, radii, spacing, typeScale } from './theme';

interface SpendCardProps {
  readonly stats: MonthStats;
  readonly month: string;
}

export function SpendCard({ stats, month }: SpendCardProps) {
  const { tokens } = useTheme();
  const { limit, left, percentUsed, level } = stats;

  const amount = (
    <Money
      paise={stats.spent}
      style={{
        fontFamily: tokens.fontNumericBold,
        fontSize: typeScale.monoLg.fontSize,
        lineHeight: typeScale.monoLg.lineHeight,
        letterSpacing: typeScale.monoLg.letterSpacing,
      }}
    />
  );

  // Early-return for the no-limit view (narrows the nulls to non-null below).
  if (limit === null || left === null || percentUsed === null || level === null) {
    return (
      <FolderCard tabColor={tokens.primary}>
        <Text
          style={{
            fontFamily: tokens.fontHeading,
            fontSize: typeScale.titleMd.fontSize,
            lineHeight: typeScale.titleMd.lineHeight,
          }}
        >
          {copy.spendOn(month)}
        </Text>
        <View style={{ marginTop: spacing.sm }}>{amount}</View>
        <Text
          variant="muted"
          style={{
            fontFamily: tokens.fontBodyMedium,
            fontSize: typeScale.bodySm.fontSize,
            lineHeight: typeScale.bodySm.lineHeight,
            marginTop: spacing.sm,
          }}
        >
          {copy.excludesLending}
        </Text>
      </FolderCard>
    );
  }

  const clampedPercent = Math.min(percentUsed, 100);
  const over = level === 'over';

  return (
    <FolderCard tabColor={tokens.primary}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm }}>
        <Text
          style={{
            fontFamily: tokens.fontHeading,
            fontSize: typeScale.titleMd.fontSize,
            lineHeight: typeScale.titleMd.lineHeight,
          }}
        >
          {copy.spendOn(month)}
        </Text>
        <View
          style={{
            backgroundColor: tokens.accentGreen,
            borderColor: tokens.border,
            borderWidth: borderWidth.thick,
            borderRadius: radii.full,
            paddingHorizontal: spacing.sm,
            paddingVertical: 2,
          }}
        >
          <Text
            style={{
              color: tokens.onAccent,
              fontFamily: tokens.fontNumeric,
              fontSize: typeScale.monoSm.fontSize,
              lineHeight: typeScale.monoSm.lineHeight,
            }}
          >
            {copy.percentUsed(percentUsed)}
          </Text>
        </View>
      </View>

      <View style={{ marginTop: spacing.md }}>{amount}</View>
      <Text
        variant="muted"
        style={{
          fontFamily: tokens.fontBodyMedium,
          fontSize: typeScale.bodySm.fontSize,
          lineHeight: typeScale.bodySm.lineHeight,
          marginTop: 2,
        }}
      >
        {copy.ofLimit(formatMoney(limit))}
      </Text>

      <View
        style={{
          height: 16,
          backgroundColor: tokens.surfaceLow,
          borderColor: tokens.border,
          borderWidth: borderWidth.thick,
          borderRadius: radii.full,
          overflow: 'hidden',
          marginTop: spacing.md,
        }}
        accessibilityLabel={`${percentUsed} percent of limit used`}
      >
        <View
          style={{
            height: '100%',
            width: `${clampedPercent}%`,
            backgroundColor: tokens[barColour(level)],
            borderRightWidth: clampedPercent < 100 ? borderWidth.thick : 0,
            borderRightColor: tokens.border,
          }}
        />
      </View>

      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: spacing.sm,
          marginTop: spacing.sm,
        }}
      >
        <Text
          style={{
            fontFamily: tokens.fontNumeric,
            fontSize: typeScale.monoSm.fontSize,
            lineHeight: typeScale.monoSm.lineHeight,
          }}
        >
          {over ? copy.overBy(formatMoney(Math.abs(left))) : copy.xLeft(formatMoney(left))}
        </Text>
        <Text
          variant="muted"
          style={{
            fontFamily: tokens.fontBodyMedium,
            fontSize: typeScale.bodySm.fontSize,
            lineHeight: typeScale.bodySm.lineHeight,
          }}
        >
          {copy.excludesLending}
        </Text>
      </View>
    </FolderCard>
  );
}
