import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { useTrial } from '../contexts/TrialContext';
import { useTheme } from '../contexts/ThemeContext';
import { Clock, Crown, AlertTriangle, Sparkles, Zap } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface GlobalTrialNotificationProps {
  onUpgradePress?: () => void;
}

export const GlobalTrialNotification: React.FC<GlobalTrialNotificationProps> = ({ 
  onUpgradePress 
}) => {
  const { trialStatus, isInTrial, getTrialDaysRemaining } = useTrial();
  const { colors, isDark } = useTheme();
  const { width } = Dimensions.get('window');

  // Only show during active trial period
  // This ensures notifications only show for users with active trials
  if (!trialStatus || !isInTrial() || !trialStatus.shouldShowPayment) {
    return null;
  }

  const daysRemaining = getTrialDaysRemaining();
  const isLastDay = daysRemaining === 1;
  const isLastWeek = daysRemaining <= 7 && daysRemaining > 1;

  const getGradientColors = () => {
    if (isLastDay) {
      return ['#FF6B6B', '#FF8C00'];
    }
    if (isLastWeek) {
      return ['#FF8C00', '#FF6B35'];
    }
    if (trialStatus.isBetaUser) {
      return ['#667eea', '#764ba2'];
    }
    return ['#10B981', '#059669'];
  };

  const getIcon = () => {
    if (trialStatus.isBetaUser) {
      return <Crown size={20} color="#FFFFFF" />;
    }
    if (isLastDay) {
      return <AlertTriangle size={20} color="#FFFFFF" />;
    }
    if (isLastWeek) {
      return <Zap size={20} color="#FFFFFF" />;
    }
    return <Sparkles size={20} color="#FFFFFF" />;
  };

  const getMessage = () => {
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

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={getGradientColors()}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.gradientContainer}
      >
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            {getIcon()}
          </View>
          <Text style={styles.message}>
            {getMessage()}
          </Text>
          {(isLastDay || isLastWeek) && (
            <TouchableOpacity
              style={styles.upgradeButton}
              onPress={onUpgradePress}
              activeOpacity={0.8}
            >
              <Text style={styles.upgradeText}>
                Upgrade Now
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  gradientContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  message: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  upgradeButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginLeft: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  upgradeText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
}); 