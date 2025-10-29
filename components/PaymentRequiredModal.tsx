import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Alert,
  Dimensions,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { 
  CreditCard, 
  Lock, 
  Crown, 
  CheckCircle, 
  AlertTriangle,
  X,
  Shield,
  Zap
} from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';
import { usePayment } from '../contexts/PaymentContext';
import { useTrial } from '../contexts/TrialContext';
import { ThemedButton } from './common/ThemedButton';
import ThemedCard from './common/ThemedCard';

const { width, height } = Dimensions.get('window');

interface PaymentRequiredModalProps {
  visible: boolean;
  onPaymentSuccess?: () => void;
}

export const PaymentRequiredModal: React.FC<PaymentRequiredModalProps> = ({
  visible,
  onPaymentSuccess
}) => {
  const { colors, isDark } = useTheme();
  const { plans, createSubscription, isLoading, isReady, error } = usePayment();
  const { trialStatus } = useTrial();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  const isBetaUser = trialStatus?.isBetaUser || false;
  const betaPlan = plans?.find(plan => plan.isBeta);
  const regularPlan = plans?.find(plan => !plan.isBeta);

  // Show loading if plans aren't loaded yet
  if (!plans || plans.length === 0) {
    return (
      <Modal
        visible={visible}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.loadingText}>Loading payment options...</Text>
          </View>
        </View>
      </Modal>
    );
  }

  const handlePlanSelect = (planId: string) => {
    setSelectedPlan(planId);
  };

  const handlePayment = async () => {
    if (!selectedPlan) {
      Alert.alert('Select a Plan', 'Please select a subscription plan to continue.');
      return;
    }

    try {
      // For now, we'll simulate a successful payment
      // In production, this would integrate with Stripe
      Alert.alert(
        'Payment Required',
        'This would integrate with Stripe payment processing. For now, simulating successful payment.',
        [
          {
            text: 'Simulate Success',
            onPress: async () => {
              try {
                // Create subscription (this would normally process payment)
                await createSubscription(selectedPlan, 'pm_test_success');
                onPaymentSuccess?.();
                Alert.alert(
                  'Welcome to Premium!',
                  'Your subscription has been activated. Enjoy all premium features!',
                  [{ text: 'OK' }]
                );
              } catch (error) {
                Alert.alert('Payment Failed', 'Please try again or contact support.');
              }
            }
          },
          {
            text: 'Simulate Failure',
            onPress: () => {
              Alert.alert('Payment Failed', 'Please try again or contact support.');
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to process payment. Please try again.');
    }
  };

  const getPlanPrice = (plan: any) => {
    if (!plan) return 0;
    return isBetaUser && plan.isBeta ? plan.price : plan.price;
  };

  const getPlanName = (plan: any) => {
    if (!plan) return 'Unknown Plan';
    if (isBetaUser && plan.isBeta) {
      return `${plan.name} (Beta User)`;
    }
    return plan.name;
  };

  // Don't render if plans are not loaded yet or payment context is not ready
  if (!isReady || !plans || plans.length === 0 || isLoading) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
    >
      <LinearGradient
        colors={colors.gradient as [string, string, ...string[]]}
        style={styles.container}
      >
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerIcon}>
              <Lock size={32} color="#FFFFFF" />
            </View>
            <Text style={styles.headerTitle}>Payment Required</Text>
            <Text style={styles.headerSubtitle}>
              Your trial has expired. Please subscribe to continue using Glucify.
            </Text>
          </View>

          {/* Warning */}
          <ThemedCard style={styles.warningCard}>
            <View style={styles.warningContent}>
              <AlertTriangle size={24} color="#DC2626" />
              <Text style={[styles.warningText, { color: colors.text }]}>
                You cannot access the app without an active subscription.
              </Text>
            </View>
          </ThemedCard>

          {/* Plans */}
          <ScrollView style={styles.plansContainer} showsVerticalScrollIndicator={false}>
            <Text style={[styles.plansTitle, { color: colors.text }]}>
              Choose Your Plan
            </Text>

            {!betaPlan && !regularPlan && (
              <View style={styles.loadingContainer}>
                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                  Loading plans...
                </Text>
              </View>
            )}

            {betaPlan && isBetaUser && (
              <TouchableOpacity
                style={[
                  styles.planCard,
                  selectedPlan === betaPlan.id && styles.selectedPlan,
                  { borderColor: colors.border }
                ]}
                onPress={() => handlePlanSelect(betaPlan.id)}
              >
                <View style={styles.planHeader}>
                  <View style={styles.planIcon}>
                    <Crown size={24} color="#FF6B35" />
                  </View>
                  <View style={styles.planInfo}>
                    <Text style={[styles.planName, { color: colors.text }]}>
                      {getPlanName(betaPlan)}
                    </Text>
                    <Text style={[styles.planPrice, { color: colors.gradient[0] }]}>
                      ${getPlanPrice(betaPlan)}/month
                    </Text>
                  </View>
                  {selectedPlan === betaPlan.id && (
                    <CheckCircle size={24} color={colors.gradient[0]} />
                  )}
                </View>
                <View style={styles.planFeatures}>
                  {betaPlan.features.map((feature, index) => (
                    <View key={index} style={styles.featureItem}>
                      <CheckCircle size={16} color={colors.gradient[0]} />
                      <Text style={[styles.featureText, { color: colors.textSecondary }]}>
                        {feature}
                      </Text>
                    </View>
                  ))}
                </View>
              </TouchableOpacity>
            )}

            {regularPlan && (
              <TouchableOpacity
                style={[
                  styles.planCard,
                  selectedPlan === regularPlan.id && styles.selectedPlan,
                  { borderColor: colors.border }
                ]}
                onPress={() => handlePlanSelect(regularPlan.id)}
              >
                <View style={styles.planHeader}>
                  <View style={styles.planIcon}>
                    <Shield size={24} color={colors.gradient[0]} />
                  </View>
                  <View style={styles.planInfo}>
                    <Text style={[styles.planName, { color: colors.text }]}>
                      {getPlanName(regularPlan)}
                    </Text>
                    <Text style={[styles.planPrice, { color: colors.gradient[0] }]}>
                      ${getPlanPrice(regularPlan)}/month
                    </Text>
                  </View>
                  {selectedPlan === regularPlan.id && (
                    <CheckCircle size={24} color={colors.gradient[0]} />
                  )}
                </View>
                <View style={styles.planFeatures}>
                  {regularPlan.features.map((feature, index) => (
                    <View key={index} style={styles.featureItem}>
                      <CheckCircle size={16} color={colors.gradient[0]} />
                      <Text style={[styles.featureText, { color: colors.textSecondary }]}>
                        {feature}
                      </Text>
                    </View>
                  ))}
                </View>
              </TouchableOpacity>
            )}
          </ScrollView>

          {/* Payment Button */}
          <View style={styles.paymentSection}>
            <ThemedButton
              title={isLoading ? "Processing..." : "Subscribe Now"}
              variant="primary"
              fullWidth
              onPress={handlePayment}
              disabled={!selectedPlan || isLoading}
              buttonStyle={styles.paymentButton}
              icon={<CreditCard size={20} color="#FFFFFF" />}
              iconPosition="left"
            />
            
            {error && (
              <Text style={[styles.errorText, { color: '#DC2626' }]}>
                {error}
              </Text>
            )}

            <Text style={[styles.termsText, { color: colors.textSecondary }]}>
              By subscribing, you agree to our Terms of Service and Privacy Policy.
              Your subscription will automatically renew monthly.
            </Text>
          </View>
        </View>
      </LinearGradient>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  headerIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 22,
  },
  warningCard: {
    marginBottom: 24,
    backgroundColor: 'rgba(220, 38, 38, 0.1)',
    borderColor: '#DC2626',
  },
  warningContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  plansContainer: {
    flex: 1,
    marginBottom: 24,
  },
  plansTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  planCard: {
    borderWidth: 2,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  selectedPlan: {
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  planIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  planInfo: {
    flex: 1,
  },
  planName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  planPrice: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  planFeatures: {
    gap: 8,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    fontSize: 14,
    flex: 1,
  },
  paymentSection: {
    gap: 16,
  },
  paymentButton: {
    height: 56,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '600',
  },
  termsText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '500',
  },
}); 