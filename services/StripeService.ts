import { Alert } from 'react-native';

export interface StripePaymentIntent {
  id: string;
  amount: number;
  currency: string;
  status: string;
  client_secret: string;
}

export interface StripeSubscription {
  id: string;
  status: string;
  current_period_end: number;
  plan_id: string;
}

export class StripeService {
  private static instance: StripeService;
  private baseUrl: string;

  private constructor() {
    this.baseUrl = process.env.EXPO_PUBLIC_BACKEND_URL || 'https://your-backend-url.com';
  }

  public static getInstance(): StripeService {
    if (!StripeService.instance) {
      StripeService.instance = new StripeService();
    }
    return StripeService.instance;
  }

  /**
   * Create a payment intent for subscription
   */
  async createPaymentIntent(planId: string, amount: number): Promise<StripePaymentIntent> {
    try {
      const response = await fetch(`${this.baseUrl}/api/stripe/create-payment-intent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planId,
          amount,
          currency: 'usd',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create payment intent');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error creating payment intent:', error);
      throw new Error('Payment setup failed');
    }
  }

  /**
   * Confirm payment with payment method
   */
  async confirmPayment(paymentIntentId: string, paymentMethodId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/stripe/confirm-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paymentIntentId,
          paymentMethodId,
        }),
      });

      if (!response.ok) {
        throw new Error('Payment confirmation failed');
      }

      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('Error confirming payment:', error);
      throw new Error('Payment failed');
    }
  }

  /**
   * Create a subscription
   */
  async createSubscription(planId: string, paymentMethodId: string): Promise<StripeSubscription> {
    try {
      const response = await fetch(`${this.baseUrl}/api/stripe/create-subscription`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planId,
          paymentMethodId,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create subscription');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error creating subscription:', error);
      throw new Error('Subscription creation failed');
    }
  }

  /**
   * Cancel subscription
   */
  async cancelSubscription(subscriptionId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/stripe/cancel-subscription`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subscriptionId,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to cancel subscription');
      }

      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('Error canceling subscription:', error);
      throw new Error('Subscription cancellation failed');
    }
  }

  /**
   * Get subscription details
   */
  async getSubscription(subscriptionId: string): Promise<StripeSubscription> {
    try {
      const response = await fetch(`${this.baseUrl}/api/stripe/subscription/${subscriptionId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to get subscription');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error getting subscription:', error);
      throw new Error('Failed to get subscription details');
    }
  }

  /**
   * Simulate payment for development/testing
   */
  async simulatePayment(planId: string): Promise<boolean> {
    return new Promise((resolve) => {
      // Simulate network delay
      setTimeout(() => {
        // Simulate 90% success rate
        const success = Math.random() > 0.1;
        if (success) {
          console.log('✅ Simulated payment successful');
          resolve(true);
        } else {
          console.log('❌ Simulated payment failed');
          resolve(false);
        }
      }, 2000);
    });
  }

  /**
   * Format amount for display
   */
  formatAmount(amount: number, currency: string = 'usd'): string {
    const formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    });
    return formatter.format(amount / 100); // Stripe amounts are in cents
  }

  /**
   * Validate payment method
   */
  validatePaymentMethod(paymentMethod: string): boolean {
    // Basic validation - in production, you'd want more robust validation
    return paymentMethod.startsWith('pm_') || paymentMethod.startsWith('pi_');
  }
}

export default StripeService; 