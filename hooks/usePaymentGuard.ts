import { useState, useEffect } from 'react';
import { Alert } from 'react-native';
import { usePayment } from '@/contexts/PaymentContext';
import { PaymentService } from '@/services/PaymentService';

interface UsePaymentGuardOptions {
  featureName?: string;
  showTrialPrompt?: boolean;
}

export const usePaymentGuard = (options: UsePaymentGuardOptions = {}) => {
  const { featureName = 'this feature', showTrialPrompt = true } = options;
  const { hasActiveSubscription, isInTrialPeriod, getTrialDaysRemaining } = usePayment();
  const [isChecking, setIsChecking] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    setIsChecking(true);
    try {
      const hasSubscription = await PaymentService.hasActiveSubscription();
      setHasAccess(hasSubscription);
    } catch (error) {
      console.error('Error checking subscription access:', error);
      setHasAccess(false);
    } finally {
      setIsChecking(false);
    }
  };

  const showSubscriptionPrompt = () => {
    const trialDays = getTrialDaysRemaining();
    
    if (isInTrialPeriod() && trialDays > 0) {
      Alert.alert(
        'Trial Active',
        `You have ${trialDays} days left in your free trial. Continue enjoying ${featureName}!`,
        [
          { text: 'Continue', style: 'default' },
          { text: 'Manage Subscription', style: 'default' }
        ]
      );
    } else {
      Alert.alert(
        'Premium Feature',
        `${featureName} is a premium feature. Start your 14-day free trial to access all features.`,
        [
          { text: 'Maybe Later', style: 'cancel' },
          { text: 'Start Free Trial', style: 'default' }
        ]
      );
    }
  };

  const guardAccess = (callback: () => void) => {
    if (hasActiveSubscription()) {
      callback();
    } else {
      showSubscriptionPrompt();
    }
  };

  return {
    hasAccess,
    isChecking,
    hasActiveSubscription: hasActiveSubscription(),
    isInTrialPeriod: isInTrialPeriod(),
    trialDaysRemaining: getTrialDaysRemaining(),
    showSubscriptionPrompt,
    guardAccess,
    refreshAccess: checkAccess,
  };
}; 