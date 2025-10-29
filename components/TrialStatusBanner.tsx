import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useTrial } from '../contexts/TrialContext';
import { useAuth } from '../contexts/AuthContext';
import { Clock, Crown, AlertTriangle, CheckCircle } from 'lucide-react-native';
import ThemedCard from './common/ThemedCard';

interface TrialStatusBannerProps {
  onUpgradePress?: () => void;
}

export const TrialStatusBanner: React.FC<TrialStatusBannerProps> = ({ onUpgradePress }) => {
  const { colors } = useTheme();
  const { trialStatus, isInTrial } = useTrial();
  const { user } = useAuth();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Show banner if user is authenticated and has trial status
    if (user && trialStatus) {
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
  }, [user, trialStatus]);

  if (!isVisible || !trialStatus) {
    return null;
  }

  const getTrialStatusInfo = () => {
    if (!isInTrial()) {
      return {
        title: 'Trial Expired',
        message: 'Your trial has ended. Upgrade to continue using all features.',
        icon: AlertTriangle,
        color: '#DC2626',
        backgroundColor: 'rgba(220, 38, 38, 0.1)',
        actionText: 'Upgrade Now'
      };
    }

    if (trialStatus.isBetaUser) {
      return {
        title: `Beta User - ${trialStatus.trialDaysRemaining} days left`,
        message: `You're one of our first 100 users! Enjoy beta pricing.`,
        icon: Crown,
        color: '#FF6B35',
        backgroundColor: 'rgba(255, 107, 53, 0.1)',
        actionText: 'Upgrade'
      };
    }

    return {
      title: `${trialStatus.trialDaysRemaining} days left in trial`,
      message: 'Enjoy all premium features during your trial period.',
      icon: Clock,
      color: '#10B981',
      backgroundColor: 'rgba(16, 185, 129, 0.1)',
      actionText: 'Upgrade'
    };
  };

  const statusInfo = getTrialStatusInfo();
  const IconComponent = statusInfo.icon;

  const handleActionPress = () => {
    if (onUpgradePress) {
      onUpgradePress();
    } else {
      Alert.alert(
        'Upgrade Your Account',
        'Would you like to upgrade to a premium subscription?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => {
            // Navigate to upgrade screen or show payment modal
            Alert.alert('Upgrade', 'Payment integration coming soon!');
          }}
        ]
      );
    }
  };

  return (
    <ThemedCard style={[styles.container, { backgroundColor: statusInfo.backgroundColor }]}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <IconComponent size={20} color={statusInfo.color} />
        </View>
        
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color: statusInfo.color }]}>
            {statusInfo.title}
          </Text>
          <Text style={[styles.message, { color: colors.textSecondary }]}>
            {statusInfo.message}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: statusInfo.color }]}
          onPress={handleActionPress}
        >
          <Text style={styles.actionText}>
            {statusInfo.actionText}
          </Text>
        </TouchableOpacity>
      </View>
    </ThemedCard>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
    overflow: 'hidden',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  message: {
    fontSize: 14,
    lineHeight: 18,
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginLeft: 12,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
}); 