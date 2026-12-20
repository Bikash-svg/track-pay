import React, { useState, useCallback, useMemo } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import {
  AlignLeft,
  ArrowUpRight,
  CalendarDays,
  Car,
  Check,
  Info,
  Handshake,
  Receipt,
  ShoppingBasket,
  ShoppingBag,
  Utensils,
  User,
} from 'lucide-react-native';
import { Field } from './Field';
import { Button } from './Button';
import { Chip } from './Chip';
import { Text } from './Text';
import { Card } from './Card';
import type { Payment, PaymentDirection, PaymentInput } from '../data/payments';
import type { LendingInput } from '../data/lending';
import { useTheme } from './useTheme';
import { copy } from './copy';
import { borderWidth, layout, radii, spacing, typeScale } from './theme';
import { validateAmount, validatePayee, validatePaidAt, CATEGORIES, type PaymentCategory } from '../domain/paymentForm';
import { formatPaise } from '../domain/amount';

export type PaymentFormDialogProps = {
  readonly mode: 'add' | 'edit';
  readonly initial?: Payment;
  readonly onSaved: (input: PaymentInput) => void | Promise<void>;
  readonly onLendingSaved?: (input: LendingInput) => void | Promise<void>;
  readonly onCancel: () => void;
  // A 6.5: optional, so Add dialogs and any other embedded use render exactly
  // as before. Edit call sites pass a confirm-then-delete handler.
  readonly onDelete?: () => void;
};

// D4.8 designed payment form (owner-approved pull-forward): visual scale for
// the amount well, per the reference image. Type scale from DESIGN-TOKENS.md.
const AMOUNT_FONT_SIZE = 32;
const AMOUNT_LINE_HEIGHT = 40;

type CategoryIcon = React.ComponentType<{ size?: number; color?: string }>;

const CATEGORY_ICONS: Record<PaymentCategory, CategoryIcon> = {
  Food: Utensils,
  Shopping: ShoppingBag,
  Bills: Receipt,
  Transport: Car,
  Other: ShoppingBasket,
  Lending: Handshake,
};

// Date utility functions
const formatDateForInput = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}`;
};

const parseDateFromInput = (input: string): Date => {
  const now = new Date();
  const match = input.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}):(\d{2}))?$/);
  if (!match) return now;
  const [_, yearStr, monthStr, dayStr, hourStr, minuteStr] = match;
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10) - 1;
  const day = parseInt(dayStr, 10);
  const hours = hourStr ? parseInt(hourStr, 10) : 0;
  const minutes = minuteStr ? parseInt(minuteStr, 10) : 0;
  return new Date(year, month, day, hours, minutes);
};

export function PaymentFormDialog({ mode, initial, onSaved, onLendingSaved, onCancel, onDelete }: PaymentFormDialogProps) {
  const { tokens } = useTheme();

  // State for form fields
  const [amount, setAmount] = useState(
    mode === 'edit' && initial ? formatPaise(initial.amountPaise) : '',
  );

  const [amountFocused, setAmountFocused] = useState(false);
  const [payeeName, setPayeeName] = useState(() => {
    if (mode === 'edit' && initial) {
      return initial.payeeName;
    }
    return '';
  });

  const [label, setLabel] = useState(() => {
    if (mode === 'edit' && initial) {
      return initial.label ?? '';
    }
    return '';
  });

  const [category, setCategory] = useState<PaymentCategory>(() => {
    if (mode === 'edit' && initial) {
      return initial.category as PaymentCategory;
    }
    return 'Other';
  });

  const [direction, setDirection] = useState<PaymentDirection>(() => {
    if (mode === 'edit' && initial) {
      return initial.direction === 'received' ? 'received' : 'spend';
    }
    return 'spend';
  });

  const [dateInput, setDateInput] = useState(() => {
    if (mode === 'edit' && initial) {
      return formatDateForInput(new Date(initial.createdAt));
    }
    return formatDateForInput(new Date());
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [pickerDate, setPickerDate] = useState(() => parseDateFromInput(dateInput));

  const [amountError, setAmountError] = useState('');
  const [payeeError, setPayeeError] = useState('');
  const [labelError, setLabelError] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const [dateError, setDateError] = useState('');

  // Validation functions
  const validatedAmount = useMemo(() => {
    const result = validateAmount(amount);
    if (result.ok) {
      setAmountError('');
    } else {
      const errorMsg = result.errors[0].message;
      setAmountError(errorMsg);
    }
    return result;
  }, [amount]);

  const validatedPayee = useMemo(() => {
    const result = validatePayee(payeeName);
    if (result.ok) {
      setPayeeError('');
    } else {
      const errorMsg = result.errors[0].message;
      setPayeeError(errorMsg);
    }
    return result;
  }, [payeeName]);

  const validatedDate = useMemo(() => {
    const parsedDate = parseDateFromInput(dateInput);
    const now = new Date();
    const result = validatePaidAt(parsedDate, now);
    if (result.ok) {
      setDateError('');
    } else {
      const errorMsg = result.errors[0].message;
      setDateError(errorMsg);
    }
    return result;
  }, [dateInput]);

  const isValid = useMemo(() => {
    return validatedAmount.ok &&
           validatedPayee.ok &&
           !dateError &&
           category !== undefined;
  }, [validatedAmount, validatedPayee, dateError, category]);

  const handleSave = useCallback(async () => {
    if (!isValid || !validatedAmount.ok || !validatedPayee.ok) return;

    const parsedDate = parseDateFromInput(dateInput);

    if (category === 'Lending') {
      const input: LendingInput = {
        borrowerName: validatedPayee.value,
        amountPaise: validatedAmount.value,
        lentAt: parsedDate.getTime(),
        note: label || null,
      };
      await onLendingSaved?.(input);
    } else {
      const input: PaymentInput = {
        amountPaise: validatedAmount.value,
        payeeName: validatedPayee.value,
        label: label || null,
        category,
        createdAt: parsedDate,
        direction,
        source: mode === 'edit' && initial ? initial.source : 'manual',
        reviewed: true,
        ...(mode === 'edit' && initial
          ? { paidAt: initial.paidAt ? new Date(initial.paidAt) : null, upiRef: initial.upiRef ?? null }
          : {}),
      };
      await onSaved(input);
    }
  }, [
    isValid, validatedAmount, validatedPayee, label, category, dateInput,
    direction, mode, initial, onSaved, onLendingSaved,
  ]);

  const openDatePicker = () => {
    setPickerDate(parseDateFromInput(dateInput));
    setShowDatePicker(true);
  };

  // D4.8: the Now shortcut writes the current moment through the same
  // formatted string the pickers use. No new validation or save logic.
  const setDateToNow = () => {
    const now = new Date();
    setPickerDate(now);
    setDateInput(formatDateForInput(now));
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
    setDateInput(formatDateForInput(merged));
  };

  return (
    <Card style={{ padding: spacing.lg, width: '100%', maxWidth: '100%' }}>
      <Text variant="muted" style={{ marginBottom: spacing.xs }}>{copy.amount}</Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          backgroundColor: tokens.interactive,
          borderColor: amountFocused ? tokens.primary : tokens.border,
          borderWidth: borderWidth.thick,
          borderRadius: radii.sm,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          marginBottom: spacing.xs,
        }}
      >
        <Text
          style={{
            fontFamily: tokens.fontNumeric,
            fontSize: typeScale.monoLg.fontSize,
            lineHeight: typeScale.monoLg.lineHeight,
            color: tokens.text,
          }}
        >
          {'\u20b9'}
        </Text>
        <TextInput
          accessible
          accessibilityLabel={copy.amount}
          value={amount}
          onChangeText={setAmount}
          onFocus={() => setAmountFocused(true)}
          onBlur={() => setAmountFocused(false)}
          keyboardType="decimal-pad"
          placeholder="0.00"
          placeholderTextColor={tokens.textMuted}
          style={{
            flex: 1,
            minHeight: layout.minTarget,
            fontSize: AMOUNT_FONT_SIZE,
            lineHeight: AMOUNT_LINE_HEIGHT,
            fontFamily: tokens.fontNumeric,
            color: tokens.text,
            paddingVertical: 0,
          }}
        />
      </View>
      {amountError && (
        <Text variant="muted" style={{ marginBottom: spacing.sm }}>{amountError}</Text>
      )}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          marginBottom: spacing.lg,
        }}
      >
        <Info size={14} color={tokens.textMuted} />
        <Text variant="muted" style={{ flex: 1 }}>{copy.useAtMostTwoDecimals}</Text>
      </View>

      <View
        testID="payment-direction-toggle"
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: spacing.sm,
          marginBottom: spacing.lg,
        }}
      >
        {(
          [
            { value: 'received', label: copy.received, icon: Check },
            { value: 'spend', label: copy.spend, icon: ArrowUpRight },
          ] as const
        ).map(({ value, label, icon: Icon }) => {
          const selected = direction === value;
          const selectedBg = value === 'received' ? tokens.positive : tokens.negative;
          const selectedColor = value === 'received' ? tokens.onAccent : tokens.onError;
          return (
            <Pressable
              key={value}
              testID={`payment-direction-${value}`}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              onPress={() => setDirection(value)}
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
              <Icon
                size={16}
                color={
                  selected
                    ? selectedColor
                    : value === 'received'
                      ? tokens.positive
                      : tokens.negative
                }
              />
              <Text
                style={{
                  color: selected ? selectedColor : tokens.text,
                  fontFamily: tokens.fontHeading,
                  fontSize: typeScale.labelLg.fontSize,
                  lineHeight: typeScale.labelLg.lineHeight,
                  flexShrink: 1,
                }}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Field
        label={category === 'Lending' ? copy.borrower : copy.toWhom}
        value={payeeName}
        onChangeText={setPayeeName}
        error={payeeError}
        accessibilityLabel={category === 'Lending' ? copy.borrower : copy.toWhom}
        icon={<User size={18} color={tokens.textMuted} />}
        placeholder={copy.payeePlaceholder}
      />

      <Field
        label={copy.whatWasThisFor}
        value={label}
        onChangeText={setLabel}
        error={labelError}
        accessibilityLabel={copy.whatWasThisFor}
        icon={<AlignLeft size={18} color={tokens.textMuted} />}
        placeholder={copy.notePlaceholder}
      />

      <Text variant="muted" style={{ marginBottom: spacing.sm }}>{copy.category}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg }}>
        {CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat];
          return (
            <Chip
              key={cat}
              selected={category === cat}
              selectedColor={cat === 'Lending' ? tokens.accentPink : tokens.primary}
              onPress={() => setCategory(cat)}
              icon={
                <Icon
                  size={14}
                  color={category === cat ? tokens.onAccent : tokens.text}
                />
              }
            >
              {cat}
            </Chip>
          );
        })}
      </View>

      <Text variant="muted" style={{ marginBottom: spacing.sm }}>{copy.date}</Text>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: spacing.sm,
          marginBottom: spacing.lg,
        }}
      >
        <Pressable
          onPress={openDatePicker}
          accessibilityRole="button"
          accessibilityLabel={`${copy.date}: ${dateInput}. Tap to change.`}
          style={{
            flex: 1,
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
          <CalendarDays size={18} color={tokens.textMuted} />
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
      {dateError && <Text variant="muted">{dateError}</Text>}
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

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.sm, marginTop: spacing.xl }}>
        {onDelete ? (
          <Button
            variant="danger"
            onPress={onDelete}
            accessibilityLabel={copy.deletePayment}
          >
            {copy.delete}
          </Button>
        ) : null}
        <Button
          variant="secondary"
          onPress={onCancel}
          accessibilityLabel={copy.cancel}
        >
          {copy.cancel}
        </Button>

        <Button
          variant="primary"
          onPress={handleSave}
          disabled={!isValid}
          accessibilityLabel={mode === 'add' ? copy.save : copy.saveChanges}
        >
          {mode === 'add' ? copy.save : copy.saveChanges}
        </Button>
      </View>
    </Card>
  );
}
