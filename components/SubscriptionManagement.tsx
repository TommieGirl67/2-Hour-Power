import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { 
  CreditCard, 
  Calendar, 
  Crown, 
  AlertTriangle, 
  CheckCircle, 
  X,
  Settings,
  RefreshCw
} from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';
import { usePayment } from '../contexts/PaymentContext';
import { PaymentService } from '../services/PaymentService';

interface SubscriptionManagementProps {
  onClose?: () => void;
}

const SubscriptionManagement: React.FC<SubscriptionManagementProps> = ({ onClose }) => {
  const { colors } = useTheme();
  const { 
    userSubscription, 
    betaStatus, 
    isLoading, 
    refreshSubscription,
    hasActiveSubscription,
    isInTrialPeriod,
    getTrialDaysRemaining
  } = usePayment();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleCancelSubscription = () => {
    Alert.alert(
      'Cancel Subscription',
      'Are you sure you want to cancel your subscription? You will lose access to premium features at the end of your current billing period.',
      [
        { text: 'Keep Subscription', style: 'cancel' },
        {
          text: 'Cancel Subscription',
          style: 'destructive',
          onPress: async () => {
            setIsProcessing(true);
            try {
              await PaymentService.cancelSubscription();
              await refreshSubscription();
              Alert.alert('Success', 'Your subscription has been canceled.');
            } catch (error) {
              Alert.alert('Error', 'Failed to cancel subscription. Please try again.');
            } finally {
              setIsProcessing(false);
            }
          },
        },
      ]
    );
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return '#4CAF50';
      case 'trial':
        return '#2196F3';
      case 'canceled':
        return '#FF9800';
      case 'past_due':
        return '#F44336';
      default:
        return colors.textSecondary;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle size={20} color="#4CAF50" />;
      case 'trial':
        return <Calendar size={20} color="#2196F3" />;
      case 'canceled':
        return <X size={20} color="#FF9800" />;
      case 'past_due':
        return <AlertTriangle size={20} color="#F44336" />;
      default:
        return null;
    }
  };

  const renderTrialInfo = () => {
    if (!isInTrialPeriod()) return null;

    const daysRemaining = getTrialDaysRemaining();
    
    return (
      <View style={[styles.trialCard, { backgroundColor: colors.card }]}>
        <View style={styles.trialHeader}>
          <Calendar size={24} color="#2196F3" />
          <Text style={[styles.trialTitle, { color: colors.text }]}>
            Free Trial Active
          </Text>
        </View>
        <Text style={[styles.trialDays, { color: colors.text }]}>
          {daysRemaining} days remaining
        </Text>
        <Text style={[styles.trialDescription, { color: colors.textSecondary }]}>
          Your trial ends on {userSubscription?.trialEnd ? formatDate(userSubscription.trialEnd) : 'N/A'}
        </Text>
        <View style={styles.trialWarning}>
          <AlertTriangle size={16} color="#FF9800" />
          <Text style={[styles.trialWarningText, { color: colors.textSecondary }]}>
            You'll be charged ${userSubscription?.planId === 'beta-plan' ? '9.99' : '24.99'} on {userSubscription?.trialEnd ? formatDate(userSubscription.trialEnd) : 'N/A'}
          </Text>
        </View>
      </View>
    );
  };

  const renderSubscriptionInfo = () => {
    if (!userSubscription) return null;

    return (
      <View style={[styles.subscriptionCard, { backgroundColor: colors.card }]}>
        <View style={styles.subscriptionHeader}>
          <CreditCard size={24} color={colors.gradient[0]} />
          <Text style={[styles.subscriptionTitle, { color: colors.text }]}>
            Subscription Details
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Status:</Text>
          <View style={styles.statusContainer}>
            {getStatusIcon(userSubscription.status)}
            <Text style={[styles.statusText, { color: getStatusColor(userSubscription.status) }]}>
              {userSubscription.status.charAt(0).toUpperCase() + userSubscription.status.slice(1)}
            </Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Plan:</Text>
          <Text style={[styles.infoValue, { color: colors.text }]}>
            {userSubscription.planId === 'beta-plan' ? 'Beta User Plan' : 'Regular Plan'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Price:</Text>
          <Text style={[styles.infoValue, { color: colors.text }]}>
            ${userSubscription.planId === 'beta-plan' ? '9.99' : '24.99'}/month
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Next Billing:</Text>
          <Text style={[styles.infoValue, { color: colors.text }]}>
            {formatDate(userSubscription.currentPeriodEnd)}
          </Text>
        </View>

        {userSubscription.cancelAtPeriodEnd && (
          <View style={styles.cancelWarning}>
            <AlertTriangle size={16} color="#FF9800" />
            <Text style={[styles.cancelWarningText, { color: colors.textSecondary }]}>
              Subscription will cancel on {formatDate(userSubscription.currentPeriodEnd)}
            </Text>
          </View>
        )}
      </View>
    );
  };

  const renderBetaStatus = () => {
    if (!betaStatus?.isBetaUser) return null;

    return (
      <View style={[styles.betaCard, { backgroundColor: colors.card }]}>
        <View style={styles.betaHeader}>
          <Crown size={24} color="#FFD700" />
          <Text style={[styles.betaTitle, { color: colors.text }]}>
            Beta User Benefits
          </Text>
        </View>
        <Text style={[styles.betaDescription, { color: colors.textSecondary }]}>
          You're one of our first 100 users! You'll be locked in at $9.99/month forever.
        </Text>
        <View style={styles.betaStats}>
          <Text style={[styles.betaStatsText, { color: colors.textSecondary }]}>
            {betaStatus.betaUserCount}/{betaStatus.maxBetaUsers} beta users
          </Text>
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.gradient[0]} />
        <Text style={[styles.loadingText, { color: colors.text }]}>
          Loading subscription details...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Subscription</Text>
        <TouchableOpacity onPress={onClose}>
          <X size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {renderTrialInfo()}
        {renderSubscriptionInfo()}
        {renderBetaStatus()}

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={refreshSubscription}
            disabled={isProcessing}
          >
            <RefreshCw size={20} color={colors.gradient[0]} />
            <Text style={[styles.refreshButtonText, { color: colors.gradient[0] }]}>
              Refresh
            </Text>
          </TouchableOpacity>

          {hasActiveSubscription() && !userSubscription?.cancelAtPeriodEnd && (
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancelSubscription}
              disabled={isProcessing}
            >
              <LinearGradient
                colors={['#FF6B6B', '#FF4757']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.cancelButtonGradient}
              >
                {isProcessing ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.cancelButtonText}>Cancel Subscription</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  trialCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  trialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  trialTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  trialDays: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  trialDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  trialWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: 'rgba(255, 152, 0, 0.1)',
    borderRadius: 8,
  },
  trialWarningText: {
    fontSize: 12,
    flex: 1,
  },
  subscriptionCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  subscriptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  subscriptionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 14,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  cancelWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: 'rgba(255, 152, 0, 0.1)',
    borderRadius: 8,
    marginTop: 12,
  },
  cancelWarningText: {
    fontSize: 12,
    flex: 1,
  },
  betaCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  betaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  betaTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  betaDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  betaStats: {
    alignItems: 'center',
  },
  betaStatsText: {
    fontSize: 12,
  },
  actions: {
    marginTop: 24,
    gap: 12,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    gap: 8,
  },
  refreshButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  cancelButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    textAlign: 'center',
  },
});

export default SubscriptionManagement; 