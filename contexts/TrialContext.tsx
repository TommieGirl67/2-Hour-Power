import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { TrialStatus } from '../types/payment';
import { supabase } from '../services/supabase';

interface TrialContextType {
  // State
  trialStatus: TrialStatus | null;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  refreshTrialStatus: () => Promise<void>;
  createTrial: () => Promise<void>;
  endTrial: () => Promise<void>;
  isInTrial: () => boolean;
  getTrialDaysRemaining: () => number;
  shouldShowPayment: () => boolean;
  clearError: () => void;
}

const TrialContext = createContext<TrialContextType | undefined>(undefined);

interface TrialProviderProps {
  children: ReactNode;
}

export const TrialProvider: React.FC<TrialProviderProps> = ({ children }) => {
  const { session, user } = useAuth();
  const [trialStatus, setTrialStatus] = useState<TrialStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load initial data only when user is authenticated
  useEffect(() => {
    if (session && user && !trialStatus) {
      if (__DEV__) {
        console.log('👤 User authenticated, loading trial data...');
      }
      loadInitialData();
    } else if (!session || !user) {
      if (__DEV__) {
        console.log('👤 User not authenticated, skipping trial data load');
      }
      setTrialStatus(null);
    }
  }, [session, user]); // Removed trialStatus from dependencies to prevent infinite loops

  const loadInitialData = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      await refreshTrialStatus();
    } catch (err) {
      console.error('❌ Error in loadInitialData:', err);
      setError(err instanceof Error ? err.message : 'Failed to load trial data');
    } finally {
      setIsLoading(false);
    }
  };

  const refreshTrialStatus = useCallback(async () => {
    try {
      if (!user?.id) {
        setTrialStatus(null);
        return;
      }

      // Get trial data from user_trials table
      const { data: trialData, error: trialError } = await supabase
        .from('user_trials')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (trialError && trialError.code !== 'PGRST116') {
        console.error('Error fetching trial data:', trialError);
        throw trialError;
      }

      // Determine trial status
      let trialStatus: TrialStatus | null = null;

      if (trialData) {
        const trialEndDate = new Date(trialData.trial_end_date);
        const currentDate = new Date();
        const trialDaysRemaining = Math.ceil((trialEndDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
        const isInTrial = trialDaysRemaining > 0 && trialData.is_active;

        trialStatus = {
          isInTrial,
          trialDaysRemaining: Math.max(0, trialDaysRemaining),
          trialEndDate: trialEndDate,
          isBetaUser: trialData.is_beta_user || false,
          betaUserNumber: trialData.beta_user_number,
          shouldShowPayment: trialDaysRemaining > 0,
        };
      }

      setTrialStatus(trialStatus);
    } catch (err) {
      console.error('Error refreshing trial status:', err);
      throw err;
    }
  }, [user?.id]);

  const createTrial = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      if (!user?.id || !user?.email) {
        throw new Error('User not authenticated');
      }

      const { error } = await supabase
        .from('user_trials')
        .insert({
          user_id: user.id,
          email: user.email,
          trial_start_date: new Date().toISOString(),
          trial_end_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), // 14 days
          is_active: true,
          is_beta_user: false,
          beta_user_number: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });

      if (error) {
        throw error;
      }

      await refreshTrialStatus();
      console.log('✅ Trial created successfully');
    } catch (err) {
      console.error('Error creating trial:', err);
      setError(err instanceof Error ? err.message : 'Failed to create trial');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const endTrial = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      const { error } = await supabase
        .from('user_trials')
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id);

      if (error) {
        throw error;
      }

      await refreshTrialStatus();
      console.log('✅ Trial ended successfully');
    } catch (err) {
      console.error('Error ending trial:', err);
      setError(err instanceof Error ? err.message : 'Failed to end trial');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const isInTrial = (): boolean => {
    return trialStatus?.isInTrial || false;
  };

  const getTrialDaysRemaining = (): number => {
    return trialStatus?.trialDaysRemaining || 0;
  };

  const shouldShowPayment = (): boolean => {
    // If no trial status, don't show payment (user might be new or still setting up)
    if (!trialStatus) {
      return false;
    }
    return trialStatus.shouldShowPayment || false;
  };

  const clearError = () => {
    setError(null);
  };

  const value: TrialContextType = {
    trialStatus,
    isLoading,
    error,
    refreshTrialStatus,
    createTrial,
    endTrial,
    isInTrial,
    getTrialDaysRemaining,
    shouldShowPayment,
    clearError,
  };

  return (
    <TrialContext.Provider value={value}>
      {children}
    </TrialContext.Provider>
  );
};

export const useTrial = (): TrialContextType => {
  const context = useContext(TrialContext);
  if (context === undefined) {
    throw new Error('useTrial must be used within a TrialProvider');
  }
  return context;
}; 