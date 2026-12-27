import React, { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../ui/useTheme';
import { copy } from '../../ui/copy';
import type { PaymentDirection, PaymentInput } from '../../data/payments';
import type { LendingInput } from '../../data/lending';
import { AmountStep } from './AmountStep';
import {
  DetailsStep,
  formatDateForInput,
  type AddPaymentSavePayload,
  type CustomCategoryChip,
} from './DetailsStep';

export interface AddPaymentFlowProps {
  readonly onClose: () => void;
  readonly onSaved: (input: PaymentInput) => void | Promise<void>;
  readonly onLendingSaved?: (input: LendingInput) => void | Promise<void>;
  readonly initialLending?: boolean;
}

export function AddPaymentFlow({
  onClose,
  onSaved,
  onLendingSaved,
  initialLending,
}: AddPaymentFlowProps) {
  const { tokens } = useTheme();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<'amount' | 'details'>('amount');
  const [amountPaise, setAmountPaise] = useState<number | null>(null);
  const [direction, setDirection] = useState<PaymentDirection>('spend');
  const [payeeName, setPayeeName] = useState('');
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState('Food');
  const [selectedCategoryKey, setSelectedCategoryKey] = useState('fixed:Food');
  const [customCategories, setCustomCategories] = useState<CustomCategoryChip[]>([]);
  const [nextCategoryId, setNextCategoryId] = useState(1);
  const [lending, setLending] = useState(initialLending ?? false);
  const [dateInput, setDateInput] = useState(() => formatDateForInput(new Date()));

  const resetAll = () => {
    setAmountPaise(null);
    setDirection('spend');
    setPayeeName('');
    setLabel('');
    setCategory('Food');
    setSelectedCategoryKey('fixed:Food');
    setCustomCategories([]);
    setNextCategoryId(1);
    setLending(initialLending ?? false);
    setDateInput(formatDateForInput(new Date()));
    setStep('amount');
  };

  const addCategoryFromNote = () => {
    const text = label.trim();
    if (text === '') return;
    const id = `custom:${nextCategoryId}`;
    setNextCategoryId((n) => n + 1);
    setCustomCategories((prev) => [...prev, { id, label: text }]);
    setCategory(text);
    setSelectedCategoryKey(id);
  };

  const persist = async (payload: AddPaymentSavePayload) => {
    if (payload.kind === 'lending') {
      await onLendingSaved?.(payload.input);
    } else {
      await onSaved(payload.input);
    }
  };

  const handleSave = async (payload: AddPaymentSavePayload) => {
    await persist(payload);
    onClose();
  };

  const handleAddAnother = async (payload: AddPaymentSavePayload) => {
    await persist(payload);
    resetAll();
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
      {step === 'amount' ? (
        <AmountStep
          initialAmountPaise={amountPaise}
          title={initialLending ? copy.lending.add : undefined}
          onClose={onClose}
          onAdd={(paise) => {
            setAmountPaise(paise);
            setStep('details');
          }}
        />
      ) : (
        <DetailsStep
          amountPaise={amountPaise ?? 0}
          direction={direction}
          onChangeDirection={setDirection}
          payeeName={payeeName}
          onChangePayee={setPayeeName}
          label={label}
          onChangeLabel={setLabel}
          category={category}
          selectedCategoryKey={selectedCategoryKey}
          customCategories={customCategories}
          onChangeCategory={(next, key) => {
            setCategory(next);
            setSelectedCategoryKey(key);
          }}
          onAddCategory={addCategoryFromNote}
          lending={lending}
          lendingLocked={initialLending}
          onToggleLending={() => setLending((prev) => !prev)}
          dateInput={dateInput}
          onChangeDateInput={setDateInput}
          onEditAmount={() => setStep('amount')}
          onClose={onClose}
          onSave={handleSave}
          onAddAnother={handleAddAnother}
        />
      )}
    </View>
  );
}
