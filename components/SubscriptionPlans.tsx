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
import { Check, Crown, Star } from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';
import { usePayment } from '../contexts/PaymentContext';
import { SubscriptionPlan } from '../types/payment';
import { PaymentService } from '../services/PaymentService';
import { StripeProvider, useStripe, CardField } from '../lib/stripe';

interface SubscriptionPlansProps {
  onSubscriptionCreated?: () => void;
  onClose?: () => void;
}

const SubscriptionPlansContent: React.FC<SubscriptionPlansProps> = ({ 
  onSubscriptionCreated, 
  onClose 
}) => {
  const { colors } = useTheme();
  const { plans, betaStatus, isLoading, error } = usePayment();
  const stripe = useStripe();
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardComplete, setCardComplete] = useState(false);

  const handlePlanSelect = (plan: SubscriptionPlan) => {
    setSelectedPlan(plan);
  };

  const handleSubscribe = async () => {
    if (!selectedPlan) {
      Alert.alert('Error', 'Please select a plan first');
      return;
    }

    setIsProcessing(true);

    try {
      if (!cardComplete) {
        Alert.alert('Payment Error', 'Please enter valid card details.');
        return;
      }

      // Create payment method using CardField details
      const { paymentMethod, error: paymentError } = await stripe.createPaymentMethod({
        paymentMethodType: 'Card',
      });

      if (paymentError) {
        Alert.alert('Payment Error', paymentError.message);
        return;
      }

      // Create subscription
      await PaymentService.createSubscription({
        planId: selectedPlan.id,
        paymentMethodId: paymentMethod.id,
      });

      Alert.alert(
        'Success!',
        'Your subscription has been created successfully. You now have access to all premium features.',
        [
          {
            text: 'OK',
            onPress: () => {
              onSubscriptionCreated?.();
              onClose?.();
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to create subscription');
    } finally {
      setIsProcessing(false);
    }
  };

  const renderPlanCard = (plan: SubscriptionPlan, index: number) => {
    const isSelected = selectedPlan?.id === plan.id;
    const isBeta = plan.isBeta;
    const isPopular = index === 0; // First plan is most popular

    return (
      <TouchableOpacity
        key={plan.id}
        style={[
          styles.planCard,
          {
            borderColor: isSelected ? colors.gradient[0] : colors.border,
            backgroundColor: colors.surface,
          },
        ]}
        onPress={() => handlePlanSelect(plan)}
      >
        {isPopular && (
          <View style={[styles.popularBadge, { backgroundColor: colors.gradient[0] }]}>
            <Star size={12} color="#FFFFFF" />
            <Text style={styles.popularText}>Most Popular</Text>
          </View>
        )}

        {isBeta && (
          <View style={[styles.betaBadge, { backgroundColor: colors.gradient[1] }]}>
            <Crown size={12} color="#FFFFFF" />
            <Text style={styles.betaText}>Beta</Text>
          </View>
        )}

        <View style={styles.planHeader}>
          <Text style={[styles.planName, { color: colors.text }]}>{plan.name}</Text>
          <View style={styles.priceContainer}>
            <Text style={[styles.price, { color: colors.text }]}>${plan.price}</Text>
            <Text style={[styles.interval, { color: colors.textSecondary }]}>
              /{plan.interval}
            </Text>
          </View>
        </View>

        <View style={styles.featuresContainer}>
          {plan.features.map((feature, featureIndex) => (
            <View key={featureIndex} style={styles.featureRow}>
              <Check size={16} color={colors.gradient[0]} />
              <Text style={[styles.featureText, { color: colors.textSecondary }]}>
                {feature}
              </Text>
            </View>
          ))}
        </View>

        {isBeta && betaStatus && (
          <View style={styles.betaInfo}>
            <Text style={[styles.betaInfoText, { color: colors.textSecondary }]}>
              {betaStatus.betaUserCount}/{betaStatus.maxBetaUsers} beta users
            </Text>
            {!betaStatus.canGetBetaPricing && (
              <Text style={[styles.betaFullText, { color: colors.error }]}>
                Beta slots full - Regular pricing applies
              </Text>
            )}
          </View>
        )}

        <View style={styles.trialInfo}>
          <Text style={[styles.trialText, { color: colors.textSecondary }]}>
            Start with 14-day free trial
          </Text>
          <Text style={[styles.trialSubtext, { color: colors.textSecondary }]}>
            Cancel anytime during trial
          </Text>
          <Text style={[styles.trialPricing, { color: colors.text }]}>
            Then ${plan.price}/{plan.interval}
            {plan.isBeta && ' (locked forever)'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.gradient[0]} />
        <Text style={[styles.loadingText, { color: colors.text }]}>
          Loading subscription plans...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => window.location.reload()}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Choose Your Plan</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Start your 14-day free trial today
        </Text>
      </View>

      {/* Card input field for Stripe payment */}
      <CardField
        postalCodeEnabled={false}
        placeholders={{ number: '4242 4242 4242 4242' }}
        cardStyle={{
          backgroundColor: colors.surface,
          textColor: colors.text,
          borderWidth: 1,
          borderColor: colors.border,
        }}
        style={{ width: '100%', height: 50, marginBottom: 16 }}
        onCardChange={(cardDetails) => {
          setCardComplete(!!cardDetails.complete);
        }}
      />

      <ScrollView style={styles.plansContainer} showsVerticalScrollIndicator={false}>
        {plans.map((plan, index) => renderPlanCard(plan, index))}
      </ScrollView>

      <View style={styles.footer}>
        {selectedPlan && (
          <TouchableOpacity
            style={styles.subscribeButton}
            onPress={handleSubscribe}
            disabled={isProcessing}
          >
            <LinearGradient
              colors={colors.gradient as [string, string, ...string[]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.subscribeButtonGradient}
            >
              {isProcessing ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.subscribeButtonText}>
                  Start Free Trial - ${selectedPlan.price}/{selectedPlan.interval}
                </Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
          <Text style={[styles.cancelButtonText, { color: colors.textSecondary }]}>
            Maybe Later
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const SubscriptionPlans: React.FC<SubscriptionPlansProps> = (props) => {
  const publishableKey = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || (process.env.EXPO_PUBLIC_stripePublishableKey as string) || '';

  if (!publishableKey) {
    console.error('Stripe publishable key is missing. Set EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY.');
  }
  return (
    <StripeProvider publishableKey={publishableKey}>
      <SubscriptionPlansContent {...props} />
    </StripeProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
  },
  plansContainer: {
    flex: 1,
  },
  planCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 2,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  popularBadge: {
    position: 'absolute',
    top: -8,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  popularText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  betaBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  betaText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  planHeader: {
    marginBottom: 16,
  },
  planName: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  price: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  interval: {
    fontSize: 16,
    marginLeft: 4,
  },
  featuresContainer: {
    marginBottom: 16,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  featureText: {
    fontSize: 14,
    flex: 1,
  },
  betaInfo: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 8,
  },
  betaInfoText: {
    fontSize: 12,
    textAlign: 'center',
  },
  betaFullText: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    fontWeight: '600',
  },
  trialInfo: {
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderRadius: 8,
  },
  trialText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  trialSubtext: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 2,
  },
  trialPricing: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
  },
  footer: {
    paddingTop: 20,
  },
  subscribeButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
  },
  subscribeButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  subscribeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  cancelButtonText: {
    fontSize: 16,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    alignSelf: 'center',
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default SubscriptionPlans; 