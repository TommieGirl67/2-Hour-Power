import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { PaymentService } from '../services/PaymentService';
import { useAuth } from './AuthContext';
import { 
  SubscriptionPlan, 
  UserSubscription, 
  BetaStatus,
  SubscriptionPlansResponse 
} from '../types/payment';

interface PaymentContextType {
  // State
  plans: SubscriptionPlan[];
  userSubscription: UserSubscription | null;
  betaStatus: BetaStatus | null;
  isLoading: boolean;
  isReady: boolean;
  error: string | null;
  
  // Actions
  refreshPlans: () => Promise<void>;
  refreshSubscription: () => Promise<void>;
  refreshBetaStatus: () => Promise<void>;
  createSubscription: (planId: string, paymentMethodId: string) => Promise<void>;
  hasActiveSubscription: () => boolean;
  isInTrialPeriod: () => boolean;
  getTrialDaysRemaining: () => number;
  clearError: () => void;
}

const PaymentContext = createContext<PaymentContextType | undefined>(undefined);

interface PaymentProviderProps {
  children: ReactNode;
}

export const PaymentProvider: React.FC<PaymentProviderProps> = ({ children }) => {
  const { session, user } = useAuth();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [userSubscription, setUserSubscription] = useState<UserSubscription | null>(null);
  const [betaStatus, setBetaStatus] = useState<BetaStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load initial data only when user is authenticated
  useEffect(() => {
    if (session && user && !isReady) {
      if (__DEV__) {
        console.log('👤 User authenticated, loading payment data...');
      }
      loadInitialData();
    } else if (!session || !user) {
      if (__DEV__) {
        console.log('👤 User not authenticated, skipping payment data load');
      }
      // Reset state when user is not authenticated
      setPlans([]);
      setUserSubscription(null);
      setBetaStatus(null);
      setIsReady(false);
    }
  }, [session, user]); // Removed isReady from dependencies to prevent infinite loops

  const loadInitialData = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      
      // Test backend connectivity
      const isHealthy = await PaymentService.healthCheck();
      if (!isHealthy) {
        console.warn('⚠️ Backend health check failed, but continuing...');
      }
      
      await Promise.all([
        refreshPlans(),
        refreshSubscription(),
        refreshBetaStatus(),
      ]);
      
      setIsReady(true);
    } catch (err) {
      console.error('❌ Error in loadInitialData:', err);
      setError(err instanceof Error ? err.message : 'Failed to load payment data');
    } finally {
      setIsLoading(false);
    }
  };

  const refreshPlans = useCallback(async () => {
    try {
      const plansData: SubscriptionPlansResponse = await PaymentService.getPlans();
      setPlans(plansData.plans);
    } catch (err) {
      console.error('Error refreshing plans:', err);
      throw err;
    }
  }, []);

  const refreshSubscription = useCallback(async () => {
    try {
      const subscriptionData = await PaymentService.getUserSubscription();
      setUserSubscription(subscriptionData.subscription);
    } catch (err) {
      // For trial users, subscription might be null - this is expected
      if (err instanceof Error && err.message.includes('Failed to fetch user subscription')) {
        console.log('ℹ️ No subscription found - user might be on trial');
        setUserSubscription(null);
        return;
      }
      console.error('Error refreshing subscription:', err);
      throw err;
    }
  }, []);

  const refreshBetaStatus = useCallback(async () => {
    try {
      const betaData = await PaymentService.getBetaStatus();
      setBetaStatus(betaData);
    } catch (err) {
      console.error('Error refreshing beta status:', err);
      throw err;
    }
  }, []);

  const hasActiveSubscription = (): boolean => {
    // For trial users, we should check trial status instead of subscription
    return userSubscription?.status === 'active';
  };

  const isInTrialPeriod = (): boolean => {
    if (!userSubscription?.trialEnd) return false;
    const now = new Date();
    return userSubscription.status === 'trial' && now < userSubscription.trialEnd;
  };

  const getTrialDaysRemaining = (): number => {
    if (!userSubscription?.trialEnd) return 0;
    const now = new Date();
    const diffTime = userSubscription.trialEnd.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  const clearError = () => {
    setError(null);
  };

  const createSubscription = async (planId: string, paymentMethodId: string) => {
    try {
      setIsLoading(true);
      setError(null);
      
      await PaymentService.createSubscription({ planId, paymentMethodId });
      await refreshSubscription();
      
      console.log('✅ Subscription created successfully');
    } catch (err) {
      console.error('Error creating subscription:', err);
      setError(err instanceof Error ? err.message : 'Failed to create subscription');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const value: PaymentContextType = {
    plans,
    userSubscription,
    betaStatus,
    isLoading,
    isReady,
    error,
    refreshPlans,
    refreshSubscription,
    refreshBetaStatus,
    createSubscription,
    hasActiveSubscription,
    isInTrialPeriod,
    getTrialDaysRemaining,
    clearError,
  };

  return (
    <PaymentContext.Provider value={value}>
      {children}
    </PaymentContext.Provider>
  );
};

export const usePayment = (): PaymentContextType => {
  const context = useContext(PaymentContext);
  if (context === undefined) {
    throw new Error('usePayment must be used within a PaymentProvider');
  }
  return context;
}; 