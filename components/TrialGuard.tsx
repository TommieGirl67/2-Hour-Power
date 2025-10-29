import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTrial } from '../contexts/TrialContext';
import { usePayment } from '../contexts/PaymentContext';
import { useAuth } from '../contexts/AuthContext';
import { PaymentRequiredModal } from './PaymentRequiredModal';
import { GlobalTrialNotification } from './GlobalTrialNotification';
import { router } from 'expo-router';
import { supabase } from '../services/supabase';

interface TrialGuardProps {
  children: React.ReactNode;
}

export const TrialGuard: React.FC<TrialGuardProps> = ({ children }) => {
  const { trialStatus, isInTrial, shouldShowPayment, refreshTrialStatus, createTrial, isLoading } = useTrial();
  const { hasActiveSubscription, refreshSubscription, plans, isReady } = usePayment();
  const { session, user } = useAuth();
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [hasNavigated, setHasNavigated] = useState(false);

  // Check trial status on mount and when dependencies change
  useEffect(() => {
    const checkTrialStatus = async () => {
      // Only proceed if user is authenticated
      if (!session || !user) {
        if (__DEV__) {
          console.log('👤 User not authenticated, skipping trial check');
        }
        return;
      }

      try {
        // Load payment and trial data in parallel
        await Promise.all([
          refreshSubscription().catch(err => {
            console.warn('⚠️ Failed to refresh subscription:', err);
            return null;
          }),
          refreshTrialStatus().catch(err => {
            console.warn('⚠️ Failed to refresh trial status:', err);
            return null;
          })
        ]);
        
        if (__DEV__) {
          console.log('✅ Payment and trial data loaded successfully');
        }
      } catch (error) {
        console.error('Error checking trial status:', error);
        // Don't block the app if there's an error
      }
    };

    // Run when user authentication changes
    if (session && user) {
      checkTrialStatus();
    }
  }, [session, user]); // Removed refreshTrialStatus and refreshSubscription from dependencies

  // Handle navigation based on trial status
  useEffect(() => {
    if (session && user && !hasNavigated) {
      const hasDiabetesProfile = user.user_metadata?.diabetes_type || user.user_metadata?.type;
      
      // if (__DEV__) {
      //   console.log('🔍 Navigation Logic:', {
      //     isInTrial: trialStatus ? isInTrial() : false,
      //     shouldShowPayment: trialStatus ? shouldShowPayment() : false,
      //     hasActiveSubscription: hasActiveSubscription(),
      //     isBetaUser: trialStatus?.isBetaUser,
      //     userMetadata: user.user_metadata,
      //     hasDisplayName: !!user.user_metadata?.display_name,
      //     hasDiabetesProfile: !!hasDiabetesProfile,
      //     userEmail: user.email,
      //     userCreatedAt: user.created_at,
      //     userLastSignInAt: user.last_sign_in_at
      //   });
      // }

      // If user has active subscription, go to dashboard
      if (hasActiveSubscription()) {
        router.replace('/(tabs)/dashboard');
        setHasNavigated(true);
        return;
      }

      // Check if user has a trial record in user_trials table
      const checkUserTrial = async () => {
        try {
          const { data: trialData, error } = await supabase
            .from('user_trials')
            .select('*')
            .eq('user_id', user.id)
            .single();

          if (trialData) {
            // Check if trial is still active and has remaining days
            const trialEndDate = new Date(trialData.trial_end_date);
            const currentDate = new Date();
            const trialDaysRemaining = Math.ceil((trialEndDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
            
            if (trialDaysRemaining > 0 && trialData.is_active) {
              // User has active trial with remaining days - go to dashboard
              console.log('👤 Existing user with active trial detected - going to dashboard');
              router.replace('/(tabs)/dashboard');
              setHasNavigated(true);
            } else {
              // Trial expired or inactive - go to onboarding
              console.log('🆕 User trial expired or inactive - redirecting to onboarding');
              router.replace('/onboarding');
              setHasNavigated(true);
            }
          } else {
            // User has no trial record - they are a new user
            console.log('🆕 New user detected (no trial record) - redirecting to onboarding');
            router.replace('/onboarding');
            setHasNavigated(true);
          }
        } catch (error) {
          console.error('Error checking user trial:', error);
          // Default to onboarding for new users if there's an error
          console.log('🆕 Defaulting to onboarding due to error');
          router.replace('/onboarding');
          setHasNavigated(true);
        }
      };

      checkUserTrial();
    }
  }, [session, user, trialStatus, isInTrial, shouldShowPayment, hasActiveSubscription, hasNavigated]);

  // Show payment modal if trial expired and no active subscription (only for authenticated users)
  useEffect(() => {
    if (session && user && trialStatus && !isInTrial() && shouldShowPayment() && !hasActiveSubscription()) {
      // Show payment modal when trial has expired and user needs to pay
      setShowPaymentModal(true);
    } else {
      setShowPaymentModal(false);
    }
  }, [session, user, trialStatus, isInTrial, shouldShowPayment, hasActiveSubscription]);

  // Debug logging for trial and subscription status
  useEffect(() => {
    if (session && user && trialStatus) {
      if (__DEV__) {
        console.log('🔍 Trial Status Debug:', {
          isInTrial: isInTrial(),
          trialDaysRemaining: trialStatus.trialDaysRemaining,
          shouldShowPayment: shouldShowPayment(),
          hasActiveSubscription: hasActiveSubscription(),
          isBetaUser: trialStatus.isBetaUser
        });
      }
    }
  }, [session, user, trialStatus, isInTrial, shouldShowPayment, hasActiveSubscription]);

  const handlePaymentSuccess = async () => {
    try {
      // Refresh subscription status after successful payment
      await refreshSubscription();
      setShowPaymentModal(false);
      // Navigate to dashboard after successful payment
      router.replace('/(tabs)/dashboard');
    } catch (error) {
      console.error('Error refreshing subscription after payment:', error);
    }
  };

  const handleUpgradePress = () => {
    setShowPaymentModal(true);
  }

  return (
    <View style={styles.container}>
      {/* Global trial notification (only during active trial for authenticated users) */}
      {session && user && trialStatus && isInTrial() && (
        <GlobalTrialNotification onUpgradePress={handleUpgradePress} />
      )}
      
      {/* Main content */}
      <View style={styles.content}>
        {children}
      </View>

      {/* Payment required modal (blocks all navigation when trial expires) */}
      <PaymentRequiredModal
        visible={showPaymentModal}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
}); 