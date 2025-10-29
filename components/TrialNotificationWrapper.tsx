import React, { useState, useEffect } from 'react';
import { View } from 'react-native';
import { usePayment } from '../contexts/PaymentContext';
import { TrialNotification } from './TrialNotification';

interface TrialNotificationWrapperProps {
  children: React.ReactNode;
}

export const TrialNotificationWrapper: React.FC<TrialNotificationWrapperProps> = ({ children }) => {
  const { 
    userSubscription, 
    isInTrialPeriod, 
    getTrialDaysRemaining,
    hasActiveSubscription 
  } = usePayment();
  const [showTrialNotification, setShowTrialNotification] = useState(false);

  const trialDaysRemaining = getTrialDaysRemaining();
  const isTrialActive = isInTrialPeriod();
  const isSubscriptionActive = hasActiveSubscription();

  // Show trial notification when:
  // 1. User is in trial period
  // 2. User doesn't have an active subscription
  // 3. Trial is active (not expired)
  useEffect(() => {
    const shouldShow = isTrialActive && !isSubscriptionActive && trialDaysRemaining > 0;
    setShowTrialNotification(shouldShow);
  }, [isTrialActive, isSubscriptionActive, trialDaysRemaining]);

  const handleCloseTrialNotification = () => {
    setShowTrialNotification(false);
  };

  const handleUpgrade = () => {
    // The TrialNotification component will handle the upgrade flow
    console.log('User initiated upgrade from trial notification');
  };

  return (
    <View style={{ flex: 1 }}>
      {children}
      
      {/* Trial Notification - appears at the top of the screen */}
      {showTrialNotification && (
        <TrialNotification
          visible={showTrialNotification}
          onClose={handleCloseTrialNotification}
          onUpgrade={handleUpgrade}
        />
      )}
    </View>
  );
}; 