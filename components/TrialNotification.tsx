import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useTrial } from '../contexts/TrialContext';
import { useTheme } from '../contexts/ThemeContext';
import { Clock, Crown, AlertTriangle } from 'lucide-react-native';

interface TrialNotificationProps {
  onUpgradePress?: () => void;
}

export const TrialNotification: React.FC<TrialNotificationProps> = ({ onUpgradePress }) => {
  const { trialStatus, isInTrial, getTrialDaysRemaining } = useTrial();
  const { colors, isDark } = useTheme();

  if (!trialStatus) {
    return null;
  }

  const daysRemaining = getTrialDaysRemaining();
  const isExpired = !isInTrial() && daysRemaining === 0;
  const isLastDay = daysRemaining === 1;
  const isLastWeek = daysRemaining <= 7 && daysRemaining > 1;

  const handleUpgradePress = () => {
    if (onUpgradePress) {
      onUpgradePress();
    } else {
      Alert.alert(
        'Upgrade Required',
        'Your trial has ended. Please upgrade to continue using all features.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => console.log('Navigate to upgrade') }
        ]
      );
    }
  };

  const getNotificationStyle = () => {
    if (isExpired) {
      return {
        backgroundColor: isDark ? '#dc2626' : '#fef2f2',
        borderColor: isDark ? '#dc2626' : '#fecaca',
      };
    }
    if (isLastDay) {
      return {
        backgroundColor: isDark ? '#ea580c' : '#fff7ed',
        borderColor: isDark ? '#ea580c' : '#fed7aa',
      };
    }
    if (isLastWeek) {
      return {
        backgroundColor: isDark ? '#d97706' : '#fffbeb',
        borderColor: isDark ? '#d97706' : '#fde68a',
      };
    }
    return {
      backgroundColor: isDark ? '#059669' : '#f0fdf4',
      borderColor: isDark ? '#059669' : '#bbf7d0',
    };
  };

  const getTextColor = () => {
    if (isExpired) {
      return isDark ? '#ffffff' : '#dc2626';
    }
    if (isLastDay || isLastWeek) {
      return isDark ? '#ffffff' : '#ea580c';
    }
    return isDark ? '#ffffff' : '#059669';
  };

  const getIcon = () => {
    if (isExpired) {
      return <AlertTriangle size={16} color={getTextColor()} />;
    }
    if (trialStatus.isBetaUser) {
      return <Crown size={16} color={getTextColor()} />;
    }
    return <Clock size={16} color={getTextColor()} />;
  };

  const getMessage = () => {
    if (isExpired) {
      return 'Trial expired - Upgrade required';
    }
    if (isLastDay) {
      return `Last day of trial - ${daysRemaining} day remaining`;
    }
    if (isLastWeek) {
      return `${daysRemaining} days left in trial`;
    }
    if (trialStatus.isBetaUser) {
      return `Beta User - ${daysRemaining} days left in trial`;
    }
    return `${daysRemaining} days left in trial`;
  };

  const notificationStyle = getNotificationStyle();
  const textColor = getTextColor();

  return (
    <TouchableOpacity
      style={[styles.container, notificationStyle]}
      onPress={handleUpgradePress}
      activeOpacity={0.8}
    >
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          {getIcon()}
        </View>
        <Text style={[styles.message, { color: textColor }]}>
          {getMessage()}
        </Text>
        {(isExpired || isLastDay || isLastWeek) && (
          <Text style={[styles.upgradeText, { color: textColor }]}>
            Upgrade
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconContainer: {
    marginRight: 8,
  },
  message: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  upgradeText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
}); 