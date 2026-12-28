import React, { useState } from 'react';
import { Pressable, ScrollView, ToastAndroid, View } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import {
  AlignLeft,
  ArrowUpRight,
  CalendarDays,
  Car,
  Check,
  Handshake,
  Pencil,
  Receipt,
  ShoppingBasket,
  Utensils,
  User,
  X,
} from 'lucide-react-native';
import { Field } from '../../ui/Field';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { Text } from '../../ui/Text';
import { useTheme } from '../../ui/useTheme';
import { copy } from '../../ui/copy';
import {
  borderWidth,
  iconSize,
  layout,
  radii,
  spacing,
  typeScale,
} from '../../ui/theme';
import { formatPaise } from '../../domain/amount';
import {
  validateAmount,
  validatePayee,
  validatePaidAt,
} from '../../domain/paymentForm';
import type { PaymentDirection, PaymentInput } from '../../data/payments';
import type { LendingInput } from '../../data/lending';

export interface CustomCategoryChip {
  readonly id: string;
  readonly label: string;
}

export type AddPaymentSavePayload =
  | { readonly kind: 'payment'; readonly input: PaymentInput }
  | { readonly kind: 'lending'; readonly input: LendingInput };

export interface PastBorrower {
  readonly name: string;
  readonly pendingPaise: number;
}

export interface DetailsStepProps {
  readonly amountPaise: number;
  readonly direction: PaymentDirection;
  readonly onChangeDirection: (next: PaymentDirection) => void;
  readonly payeeName: string;
  readonly onChangePayee: (next: string) => void;
  readonly label: string;
  readonly onChangeLabel: (next: string) => void;
  readonly category: string;
  readonly selectedCategoryKey: string;
  readonly customCategories: readonly CustomCategoryChip[];
  readonly onChangeCategory: (next: string, key: string) => void;
  readonly onAddCategory: () => void;
  readonly lending: boolean;
  readonly lendingLocked?: boolean;
  readonly pastBorrowers?: readonly PastBorrower[];
  readonly borrowerLocked?: boolean;
  readonly onToggleLending: () => void;
  readonly dateInput: string;
  readonly onChangeDateInput: (next: string) => void;
  readonly onEditAmount: () => void;
  readonly onClose: () => void;
  readonly onSave: (payload: AddPaymentSavePayload) => void | Promise<void>;
  readonly onAddAnother: (payload: AddPaymentSavePayload) => void | Promise<void>;
}

type CategoryIcon = React.ComponentType<{ size?: number; color?: string }>;

const CATEGORY_ICONS: Record<string, CategoryIcon> = {
  Food: Utensils,
  Travel: Car,
  Groceries: ShoppingBasket,
  Bills: Receipt,
};

export const formatDateForInput = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}`;
};

export const parseDateFromInput = (input: string): Date => {
  const now = new Date();
  const match = input.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}):(\d{2}))?$/);
  if (!match) return now;
  const [, yearStr, monthStr, dayStr, hourStr, minuteStr] = match;
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10) - 1;
  const day = parseInt(dayStr, 10);
  const hours = hourStr ? parseInt(hourStr, 10) : 0;
  const minutes = minuteStr ? parseInt(minuteStr, 10) : 0;
  return new Date(year, month, day, hours, minutes);
};

export function DetailsStep({
  amountPaise,
  direction,
  onChangeDirection,
  payeeName,
  onChangePayee,
  label,
  onChangeLabel,
  category,
  selectedCategoryKey,
  customCategories,
  onChangeCategory,
  onAddCategory,
  lending,
  lendingLocked = false,
  pastBorrowers = [],
  borrowerLocked = false,
  onToggleLending,
  dateInput,
  onChangeDateInput,
  onEditAmount,
  onClose,
  onSave,
  onAddAnother,
}: DetailsStepProps) {
  const { tokens } = useTheme();
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [pickerDate, setPickerDate] = useState(() => parseDateFromInput(dateInput));
  const [saving, setSaving] = useState(false);

  const amountResult = validateAmount(formatPaise(amountPaise));
  const payeeResult = validatePayee(payeeName);
  const borrowerMissing = lending && payeeName.trim() === '';
  const payeeError = borrowerMissing ? copy.lending.borrowerRequired : '';
  const parsedDate = parseDateFromInput(dateInput);
  const dateResult = validatePaidAt(parsedDate, new Date());
  const amountError = amountResult.ok ? '' : amountResult.errors[0].message;
  const dateError = dateResult.ok ? '' : dateResult.errors[0].message;
  const isValid = amountResult.ok && payeeResult.ok && !borrowerMissing && dateResult.ok;

  const showLockedToast = () => {
    ToastAndroid.show(copy.lending.modeLocked, ToastAndroid.SHORT);
  };

  const handleDirectionPress = (value: PaymentDirection) => {
    if (lendingLocked) {
      showLockedToast();
      return;
    }
    onChangeDirection(value);
  };

  const handleLendingPress = () => {
    if (lendingLocked) {
      showLockedToast();
      return;
    }
    onToggleLending();
  };

  const handleCategoryPress = (next: string, key: string) => {
    if (lending) {
      if (lendingLocked) {
        showLockedToast();
        return;
      }
      onToggleLending();
    }
    onChangeCategory(next, key);
  };

  const openDatePicker = () => {
    setPickerDate(parseDateFromInput(dateInput));
    setShowDatePicker(true);
  };

  const setDateToNow = () => {
    const now = new Date();
    setPickerDate(now);
    onChangeDateInput(formatDateForInput(now));
  };

  const onDateChange = (event: DateTimePickerEvent, picked?: Date) => {
    setShowDatePicker(false);
    if (event.type !== 'set' || !picked) return;
    const merged = new Date(pickerDate);
    merged.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
    setPickerDate(merged);
    setShowTimePicker(true);
  };

  const onTimeChange = (event: DateTimePickerEvent, picked?: Date) => {
    setShowTimePicker(false);
    if (event.type !== 'set' || !picked) return;
    const merged = new Date(pickerDate);
    merged.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
    setPickerDate(merged);
    onChangeDateInput(formatDateForInput(merged));
  };

  const handleSave = async (addAnother: boolean) => {
    if (!isValid || !amountResult.ok || !payeeResult.ok || saving) return;
    setSaving(true);
    try {
      let payload: AddPaymentSavePayload;
      if (lending) {
        payload = {
          kind: 'lending',
          input: {
            borrowerName: payeeResult.value,
            amountPaise: amountResult.value,
            lentAt: parsedDate.getTime(),
            note: label || null,
          },
        };
      } else {
        payload = {
          kind: 'payment',
          input: {
            amountPaise: amountResult.value,
            payeeName: payeeResult.value,
            label: label || null,
            category,
            createdAt: parsedDate,
            source: 'manual',
            reviewed: true,
            direction,
          },
        };
      }
      if (addAnother) await onAddAnother(payload);
      else await onSave(payload);
    } finally {
      setSaving(false);
    }
  };

  const directionButton = (
    value: PaymentDirection,
    title: string,
    icon: React.ReactNode,
  ) => {
    const selected = direction === value;
    const selectedBg = value === 'received' ? tokens.positive : tokens.negative;
    const selectedColor = value === 'received' ? tokens.onAccent : tokens.onError;
    return (
      <Pressable
        testID={`direction-${value}`}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ selected }}
        onPress={() => handleDirectionPress(value)}
        style={{
          flex: 1,
          minHeight: layout.minTarget,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.xs,
          paddingHorizontal: spacing.sm,
          borderRadius: radii.sm,
          borderWidth: borderWidth.thick,
          borderColor: tokens.border,
          backgroundColor: selected ? selectedBg : tokens.card,
        }}
      >
        {icon}
        <Text
          style={{
            color: selected ? selectedColor : tokens.text,
            fontFamily: tokens.fontHeading,
            fontSize: typeScale.labelLg.fontSize,
            lineHeight: typeScale.labelLg.lineHeight,
            flexShrink: 1,
          }}
        >
          {title}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: tokens.canvas }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing.sm,
          paddingHorizontal: spacing.page,
          paddingTop: spacing.page,
        }}
      >
        <Text
          style={{
            flexShrink: 1,
            fontFamily: tokens.fontHeading,
            fontSize: typeScale.headlineMd.fontSize,
            lineHeight: typeScale.headlineMd.lineHeight,
          }}
        >
          {copy.addPayment}
        </Text>
        <Pressable
          testID="add-payment-close"
          accessibilityRole="button"
          accessibilityLabel={copy.close}
          onPress={onClose}
          style={{
            width: layout.minTarget,
            height: layout.minTarget,
            borderRadius: layout.minTarget / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: tokens.surfaceLow,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
          }}
        >
          <X size={iconSize.md} color={tokens.text} />
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: spacing.page,
          gap: spacing.md,
          flexGrow: 1,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
            borderWidth: borderWidth.thick,
            borderColor: tokens.border,
            borderRadius: radii.md,
            backgroundColor: tokens.card,
            padding: spacing.lg,
          }}
        >
          <Text
            style={{
              flexShrink: 1,
              color: amountError ? tokens.negative : tokens.text,
              fontFamily: tokens.fontNumeric,
              fontSize: typeScale.monoLg.fontSize,
              lineHeight: typeScale.monoLg.lineHeight,
            }}
          >
            {`\u20b9${formatPaise(amountPaise)}`}
          </Text>
          <Pressable
            testID="edit-amount"
            accessibilityRole="button"
            accessibilityLabel={copy.editAmount}
            onPress={onEditAmount}
            style={{
              width: layout.minTarget,
              height: layout.minTarget,
              borderRadius: layout.minTarget / 2,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: tokens.surfaceLow,
              borderWidth: borderWidth.thick,
              borderColor: tokens.border,
            }}
          >
            <Pencil size={iconSize.md} color={tokens.text} />
          </Pressable>
        </View>
        {amountError ? <Text variant="muted">{amountError}</Text> : null}

        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {directionButton(
            'received',
            copy.received,
            <Check
              size={iconSize.sm}
              color={direction === 'received' ? tokens.onAccent : tokens.positive}
            />,
          )}
          {directionButton(
            'spend',
            copy.spend,
            <ArrowUpRight
              size={iconSize.sm}
              color={direction === 'spend' ? tokens.onError : tokens.negative}
            />,
          )}
        </View>

        <Field
          label={lending ? copy.borrower : copy.toWhom}
          value={payeeName}
          onChangeText={onChangePayee}
          accessibilityLabel={lending ? copy.borrower : copy.toWhom}
          error={payeeError}
          editable={!borrowerLocked}
          icon={
            lending ? (
              <Handshake size={iconSize.sm} color={tokens.textMuted} />
            ) : (
              <User size={iconSize.sm} color={tokens.textMuted} />
            )
          }
          placeholder={copy.payeeExamples}
        />

        {lending && !borrowerLocked && pastBorrowers.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.xs }}
          >
            {pastBorrowers.map((borrower, index) => (
              <Pressable
                key={`${borrower.name}-${index}`}
                testID={`past-borrower-${index}`}
                accessibilityRole="button"
                accessibilityLabel={borrower.name}
                onPress={() => onChangePayee(borrower.name)}
                style={{
                  minHeight: layout.minTarget,
                  justifyContent: 'center',
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.xs,
                  borderRadius: radii.sm,
                  borderWidth: borderWidth.thick,
                  borderColor: tokens.border,
                  backgroundColor: tokens.surfaceLow,
                }}
              >
                <Text
                  style={{
                    color: tokens.text,
                    fontFamily: tokens.fontHeading,
                    fontSize: typeScale.labelLg.fontSize,
                    lineHeight: typeScale.labelLg.lineHeight,
                  }}
                >
                  {borrower.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: spacing.sm }}>
          <Field
            label={copy.whatFor}
            value={label}
            onChangeText={onChangeLabel}
            accessibilityLabel={copy.whatFor}
            icon={<AlignLeft size={iconSize.sm} color={tokens.textMuted} />}
            placeholder={copy.noteExamples}
            style={{ flex: 1, minWidth: layout.avatarLarge * 3, marginBottom: spacing.sm }}
          />
          <Pressable
            testID="add-category"
            accessibilityRole="button"
            accessibilityLabel={copy.addCategory}
            onPress={onAddCategory}
            style={{
              width: layout.minTarget,
              height: layout.minTarget,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: spacing.sm,
              borderRadius: radii.sm,
              borderWidth: borderWidth.thick,
              borderColor: tokens.border,
              backgroundColor: tokens.card,
            }}
          >
            <Text
              style={{
                color: tokens.text,
                fontFamily: tokens.fontHeading,
                fontSize: typeScale.headlineMd.fontSize,
                lineHeight: typeScale.headlineMd.lineHeight,
              }}
            >
              +
            </Text>
          </Pressable>
          <Pressable
            testID="lending-button"
            accessibilityRole="button"
            accessibilityLabel={copy.lendingButton}
            accessibilityState={{ selected: lending }}
            onPress={handleLendingPress}
            style={{
              minHeight: layout.minTarget,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.xs,
              paddingHorizontal: spacing.md,
              marginBottom: spacing.sm,
              borderRadius: radii.sm,
              borderWidth: borderWidth.thick,
              borderColor: tokens.border,
              backgroundColor: lending ? tokens.accentPink : tokens.card,
            }}
          >
            <Handshake
              size={iconSize.sm}
              color={lending ? tokens.onAccent : tokens.text}
            />
            <Text
              style={{
                color: lending ? tokens.onAccent : tokens.text,
                fontFamily: tokens.fontHeading,
                fontSize: typeScale.labelLg.fontSize,
                lineHeight: typeScale.labelLg.lineHeight,
              }}
            >
              {copy.lendingButton}
            </Text>
          </Pressable>
        </View>

        <Text variant="muted" style={{ marginBottom: spacing.xs }}>{copy.category}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm }}>
          {copy.categoryChips.map((cat) => {
            const Icon = CATEGORY_ICONS[cat];
            const key = `fixed:${cat}`;
            const selected = !lending && selectedCategoryKey === key;
            return (
              <Chip
                key={key}
                selected={selected}
                selectedColor={tokens.primary}
                onPress={() => handleCategoryPress(cat, key)}
                icon={
                  <Icon
                    size={14}
                    color={selected ? tokens.onAccent : tokens.text}
                  />
                }
              >
                {cat}
              </Chip>
            );
          })}
          {customCategories.map((chip) => {
            const selected = !lending && selectedCategoryKey === chip.id;
            return (
              <Chip
                key={chip.id}
                selected={selected}
                selectedColor={tokens.primary}
                onPress={() => handleCategoryPress(chip.label, chip.id)}
              >
                {chip.label}
              </Chip>
            );
          })}
        </View>

        <Text variant="muted" style={{ marginBottom: spacing.xs }}>{copy.date}</Text>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: spacing.sm,
            marginBottom: spacing.sm,
          }}
        >
          <Pressable
            onPress={openDatePicker}
            accessibilityRole="button"
            accessibilityLabel={`${copy.date}: ${dateInput}. Tap to change.`}
            style={{
              flex: 1,
              minWidth: layout.minTarget * 3,
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              minHeight: layout.minTarget,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              borderWidth: borderWidth.thick,
              borderColor: tokens.border,
              borderRadius: radii.sm,
              backgroundColor: tokens.interactive,
            }}
          >
            <CalendarDays size={iconSize.sm} color={tokens.textMuted} />
            <Text variant="numeric" style={{ flexShrink: 1 }}>{dateInput}</Text>
          </Pressable>
          <Button
            variant="secondary"
            onPress={setDateToNow}
            accessibilityLabel={copy.now}
            style={{
              backgroundColor: tokens.card,
              borderWidth: borderWidth.thick,
              borderColor: tokens.border,
              borderRadius: radii.sm,
            }}
          >
            {copy.now}
          </Button>
        </View>
        {dateError ? <Text variant="muted">{dateError}</Text> : null}

        {showDatePicker && (
          <DateTimePicker
            value={pickerDate}
            mode="date"
            display="default"
            onChange={onDateChange}
          />
        )}
        {showTimePicker && (
          <DateTimePicker
            value={pickerDate}
            mode="time"
            display="default"
            is24Hour
            onChange={onTimeChange}
          />
        )}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.lg }}>
          <Button
            variant="secondary"
            onPress={onClose}
            accessibilityLabel={copy.cancel}
            style={{ flex: 1 }}
          >
            {copy.cancel}
          </Button>
          <Button
            variant="primary"
            onPress={() => handleSave(false)}
            disabled={!isValid || saving}
            accessibilityLabel={copy.save}
            style={{ flex: 1 }}
          >
            {copy.save}
          </Button>
        </View>
        <Button
          variant="secondary"
          onPress={() => handleSave(true)}
          disabled={!isValid || saving}
          accessibilityLabel={copy.addAnother}
          style={{ width: '100%', marginTop: spacing.xs }}
        >
          {copy.addAnother}
        </Button>
      </ScrollView>
    </View>
  );
}
