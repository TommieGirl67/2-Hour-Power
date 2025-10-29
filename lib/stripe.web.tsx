import React from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe as useWebStripe, useElements } from '@stripe/react-stripe-js';

type StripeProviderProps = {
  publishableKey: string;
  children: React.ReactNode;
};

export const StripeProvider: React.FC<StripeProviderProps> = ({ publishableKey, children }) => {
  const stripePromise = React.useMemo(() => loadStripe(publishableKey), [publishableKey]);
  return <Elements stripe={stripePromise}>{children}</Elements>;
};

type CardFieldProps = {
  postalCodeEnabled?: boolean;
  placeholders?: { number?: string };
  cardStyle?: React.CSSProperties & { textColor?: string };
  style?: React.CSSProperties;
  onCardChange?: (info: { complete: boolean }) => void;
};

export const CardField: React.FC<CardFieldProps> = ({ cardStyle, style, onCardChange }) => {
  return (
    <div style={{ width: '100%', ...style }}>
      <CardElement
        options={{
          style: {
            base: {
              color: (cardStyle as any)?.textColor,
              '::placeholder': { color: '#aab7c4' },
              backgroundColor: (cardStyle as any)?.backgroundColor,
              borderColor: (cardStyle as any)?.borderColor,
              borderWidth: (cardStyle as any)?.borderWidth,
              fontSize: '16px',
            },
          },
        }}
        onChange={(e) => onCardChange?.({ complete: !!e.complete })}
      />
    </div>
  );
};

export const useStripe = () => {
  const stripe = useWebStripe();
  const elements = useElements();
  return {
    createPaymentMethod: async (_params: any) => {
      if (!stripe || !elements) {
        return { error: { message: 'Stripe not initialized' } };
      }
      const card = elements.getElement(CardElement);
      if (!card) {
        return { error: { message: 'Card element not found' } };
      }
      const result = await stripe.createPaymentMethod({ type: 'card', card });
      if (result.error) return { error: result.error } as any;
      return { paymentMethod: result.paymentMethod } as any;
    },
  } as any;
};

