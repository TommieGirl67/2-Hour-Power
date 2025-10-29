import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { 
  CreditCard, 
  Apple, 
  Smartphone, 
  Zap,
  CheckCircle,
  Crown,
  Shield,
  ArrowRight,
  Clock,
  Heart,
  Star,
  ArrowLeft
} from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useTrial } from '../contexts/TrialContext';
import { usePayment } from '../contexts/PaymentContext';
import { ThemedButton } from '../components/common/ThemedButton';
import ThemedCard from '../components/common/ThemedCard';
import { router, useLocalSearchParams } from 'expo-router';

interface PaymentPlan {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  period: 'trial' | 'monthly' | 'yearly';
  features: string[];
  isPopular?: boolean;
  isBeta?: boolean;
}

export default function PaymentScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { trialStatus, createTrial } = useTrial();
  const { createSubscription } = usePayment();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const params = useLocalSearchParams();
  const fromOnboarding = params.fromOnboarding === 'true';

  // Check if user is beta user (for now, consider all users as beta for testing)
  const isBetaUser = true; // user?.user_metadata?.is_beta_user || true;

  // Define payment plans
  const paymentPlans: PaymentPlan[] = [
    {
      id: 'trial',
      name: 'Free Trial',
      price: 0,
      period: 'trial',
      features: [
        '14 days trial',
        'AI-powered insights',
        'Device integration',
        'No credit card required'
      ]
    },
    {
      id: isBetaUser ? 'beta-monthly' : 'regular-monthly',
      name: isBetaUser ? 'Beta Monthly' : 'Regular Monthly',
      price: isBetaUser ? 9.99 : 24.99,
      period: 'monthly',
      features: [
        'All trial features',
        'Priority support',
        'Advanced analytics',
        'Custom insights',
        'Unlimited data storage'
      ],
      isBeta: isBetaUser
    },
    {
      id: isBetaUser ? 'beta-yearly' : 'regular-yearly',
      name: isBetaUser ? 'Beta Yearly' : 'Regular Yearly',
      price: isBetaUser ? 95.90 : 239.90, // Beta: $9.99 * 12 * 0.8, Regular: $24.99 * 12 * 0.8
      originalPrice: isBetaUser ? 119.88 : 299.88, // Beta: $9.99 * 12, Regular: $24.99 * 12
      period: 'yearly',
      features: [
        'All monthly features',
        '20% discount',
        'Early access to new features',
        'Premium customer support',
        isBetaUser ? 'Annual savings of $23.98' : 'Annual savings of $59.98'
      ],
      isPopular: true,
      isBeta: isBetaUser
    }
  ];

  const handleStartTrial = async () => {
    try {
      setIsProcessing(true);
      await createTrial();
      Alert.alert(
        'Trial Started!',
        'Your 14-day free trial has been activated. Enjoy exploring Glucify!',
        [{ text: 'OK', onPress: () => router.replace('/(tabs)/dashboard') }]
      );
    } catch (error) {
      console.error('Error starting trial:', error);
      Alert.alert('Error', 'Failed to start trial. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubscribe = async () => {
    if (!selectedPlan || selectedPlan === 'trial') {
      Alert.alert('Select a Plan', 'Please select a subscription plan to continue.');
      return;
    }

    try {
      setIsProcessing(true);
      
      // Navigate to Stripe payment page
      router.push({
        pathname: '/stripe-payment',
        params: { 
          planId: selectedPlan,
          planName: paymentPlans.find(p => p.id === selectedPlan)?.name || 'Premium Plan'
        }
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to process payment. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSkipPayment = () => {
    if (fromOnboarding) {
      router.back();
    } else {
      Alert.alert(
        'Skip Payment',
        'You can always upgrade to premium later. For now, let\'s connect your device.',
        [{ text: 'OK', onPress: () => router.replace('/device-connection') }]
      );
    }
  };

  const handleBack = () => {
    router.back();
  };

  const getPlanDisplayPrice = (plan: PaymentPlan) => {
    if (plan.period === 'trial') return 'Free';
    if (plan.period === 'monthly') return `$${plan.price}/month`;
    if (plan.period === 'yearly') return `$${plan.price}/year`;
    return '';
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={colors.gradient as [string, string, ...string[]]}
        style={styles.header}
      >
        
        <Text style={styles.headerTitle}>Choose Your Plan</Text>
        <Text style={styles.headerSubtitle}>
          Start with a free trial or subscribe to unlock all features
        </Text>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Payment Plans */}
        {paymentPlans.map((plan) => (
          <ThemedCard key={plan.id} style={styles.section}>
            {plan.isPopular && (
              <View style={styles.popularBadge}>
                <Star size={12} color="#FFD700" />
                <Text style={styles.popularText}>Most Popular</Text>
              </View>
            )}
            
            <View style={styles.planHeader}>
              <View style={styles.planIcon}>
                {plan.period === 'trial' ? (
                  <Crown size={24} color="#FF6B35" />
                ) : plan.period === 'monthly' ? (
                  <Shield size={24} color={colors.gradient[0]} />
                ) : (
                  <Heart size={24} color={colors.gradient[0]} />
                )}
              </View>
              <View style={styles.planInfo}>
                <Text style={[styles.planName, { color: colors.text }]}>
                  {plan.name}
                  {plan.isBeta && (
                    <Text style={styles.betaBadge}> (Beta)</Text>
                  )}
                </Text>
                <View style={styles.priceContainer}>
                  <Text style={[styles.planPrice, { color: colors.gradient[0] }]}>
                    {getPlanDisplayPrice(plan)}
                  </Text>
                  {plan.originalPrice && (
                    <Text style={[styles.originalPrice, { color: colors.textSecondary }]}>
                      ${plan.originalPrice}
                    </Text>
                  )}
                </View>
              </View>
              {selectedPlan === plan.id && (
                <CheckCircle size={24} color={colors.gradient[0]} />
              )}
            </View>
            
            <View style={styles.planFeatures}>
              {plan.features.map((feature, index) => (
                <View key={index} style={styles.featureRow}>
                  <CheckCircle size={16} color={colors.gradient[0]} />
                  <Text style={[styles.featureText, { color: colors.textSecondary }]}>
                    {feature}
                  </Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={[
                styles.planCard,
                selectedPlan === plan.id && styles.selectedPlan,
                { borderColor: colors.border }
              ]}
              onPress={() => setSelectedPlan(plan.id)}
            >
              <Text style={[styles.selectText, { color: colors.text }]}>
                {selectedPlan === plan.id ? 'Selected' : 'Select Plan'}
              </Text>
            </TouchableOpacity>
          </ThemedCard>
        ))}

        {/* Payment Methods */}
        <ThemedCard style={styles.section}>
          <View style={styles.sectionHeader}>
            <CreditCard size={24} color={colors.gradient[0]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Secure Payment Methods
            </Text>
          </View>

          <Text style={[styles.paymentDescription, { color: colors.textSecondary }]}>
            Choose your preferred payment method. All payments are processed securely through Stripe.
          </Text>

          <View style={styles.paymentMethods}>
            <View style={styles.paymentIcon}>
              <Apple size={24} color={colors.text} />
              <Text style={[styles.paymentText, { color: colors.textSecondary }]}>
                Apple Pay
              </Text>
            </View>
            <View style={styles.paymentIcon}>
              <CreditCard size={24} color={colors.text} />
              <Text style={[styles.paymentText, { color: colors.textSecondary }]}>
                Google Pay
              </Text>
            </View>
                          <View style={styles.paymentIcon}>
                <CreditCard size={24} color={colors.text} />
                <Text style={[styles.paymentText, { color: colors.textSecondary }]}>
                  Stripe
                </Text>
              </View>
          </View>
        </ThemedCard>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          {selectedPlan === 'trial' ? (
            <ThemedButton
              title="Start Free Trial"
              variant="primary"
              fullWidth
              onPress={handleStartTrial}
              disabled={isProcessing}
              icon={<Zap size={20} color="#FFFFFF" />}
              iconPosition="left"
              buttonStyle={styles.trialButton}
            />
          ) : selectedPlan ? (
            <ThemedButton
              title="Continue to Payment"
              variant="primary"
              fullWidth
              onPress={handleSubscribe}
              disabled={isProcessing}
              icon={<CreditCard size={20} color="#FFFFFF" />}
              iconPosition="left"
              buttonStyle={styles.subscribeButton}
            />
          ) : (
            <ThemedButton
              title="Select a Plan"
              variant="outline"
              fullWidth
              disabled={true}
              buttonStyle={styles.disabledButton}
            />
          )}


        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 40,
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
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  section: {
    marginBottom: 20,
    position: 'relative',
  },
  popularBadge: {
    position: 'absolute',
    top: -10,
    right: 20,
    backgroundColor: '#FFD700',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 1,
  },
  popularText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#000',
    marginLeft: 4,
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
  betaBadge: {
    fontSize: 14,
    color: '#FF6B35',
    fontWeight: '600',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  planPrice: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  originalPrice: {
    fontSize: 16,
    textDecorationLine: 'line-through',
  },
  planFeatures: {
    marginBottom: 16,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  featureText: {
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
  planCard: {
    borderWidth: 2,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  selectedPlan: {
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  selectText: {
    fontSize: 16,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  paymentDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  paymentMethods: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  paymentIcon: {
    alignItems: 'center',
  },
  paymentText: {
    fontSize: 12,
    marginTop: 4,
  },
  actionButtons: {
    paddingBottom: 40,
  },
  trialButton: {
    height: 56,
    marginBottom: 16,
  },
  subscribeButton: {
    height: 56,
    marginBottom: 16,
  },
  disabledButton: {
    height: 56,
    marginBottom: 16,
    opacity: 0.5,
  },
  skipContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  skipText: {
    fontSize: 16,
    fontWeight: '500',
  },
  backButton: {
    position: 'absolute',
    top: 60,
    left: 20,
    zIndex: 1,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
}); 