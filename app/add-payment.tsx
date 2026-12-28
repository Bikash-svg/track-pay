import React from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { AddPaymentFlow } from '../src/features/payment/AddPaymentFlow';
import { usePayments } from '../src/data/payments';
import { addLending } from '../src/data/lending';

function closeFlow() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function AddPaymentScreen() {
  const { addPayment } = usePayments();
  const params = useLocalSearchParams<{ lending?: string; borrower?: string }>();

  return (
    <AddPaymentFlow
      initialLending={params.lending === '1'}
      initialBorrower={params.borrower}
      onClose={closeFlow}
      onSaved={async (input) => {
        await addPayment(input);
      }}
      onLendingSaved={async (input) => {
        await addLending(input);
      }}
    />
  );
}
