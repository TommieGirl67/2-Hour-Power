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
  Heart
} from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useTrial } from '../contexts/TrialContext';
import { usePayment } from '../contexts/PaymentContext';
import { ThemedButton } from '../components/common/ThemedButton';
import ThemedCard from '../components/common/ThemedCard';
import { router } from 'expo-router';

export default function PaymentTrialScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { trialStatus, createTrial } = useTrial();
  const { plans, createSubscription } = usePayment();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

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
    if (!selectedPlan) {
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
          planName: plans?.find(p => p.id === selectedPlan)?.name || 'Premium Plan'
        }
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to process payment. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSkipPayment = () => {
    Alert.alert(
      'Skip Payment',
      'You can always upgrade to premium later. For now, let\'s connect your device.',
      [{ text: 'OK', onPress: () => router.replace('/device-connection') }]
    );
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
        {/* Trial Information */}
        <ThemedCard style={styles.section}>
          <View style={styles.trialHeader}>
            <Crown size={32} color="#FF6B35" />
            <Text style={[styles.trialTitle, { color: colors.text }]}>
              Free Trial
            </Text>
          </View>
          
          <Text style={[styles.trialDescription, { color: colors.textSecondary }]}>
            Start with a 14-day free trial to explore all Glucify features. No credit card required.
          </Text>

          <View style={styles.trialFeatures}>
            <View style={styles.featureRow}>
              <CheckCircle size={16} color={colors.gradient[0]} />
              <Text style={[styles.featureText, { color: colors.text }]}>
                Full access to all features
              </Text>
            </View>
            <View style={styles.featureRow}>
              <CheckCircle size={16} color={colors.gradient[0]} />
              <Text style={[styles.featureText, { color: colors.text }]}>
                AI-powered insights
              </Text>
            </View>
            <View style={styles.featureRow}>
              <CheckCircle size={16} color={colors.gradient[0]} />
              <Text style={[styles.featureText, { color: colors.text }]}>
                Device integration
              </Text>
            </View>
            <View style={styles.featureRow}>
              <CheckCircle size={16} color={colors.gradient[0]} />
              <Text style={[styles.featureText, { color: colors.text }]}>
                Cancel anytime
              </Text>
            </View>
          </View>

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
        </ThemedCard>

        {/* Subscription Plans */}
        <ThemedCard style={styles.section}>
          <View style={styles.sectionHeader}>
            <CreditCard size={24} color={colors.gradient[0]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Premium Plans
            </Text>
          </View>

          <Text style={[styles.planDescription, { color: colors.textSecondary }]}>
            Choose a plan that works best for you. All plans include Apple Pay, Google Pay, and Stripe support.
          </Text>

          {plans?.map((plan) => (
            <TouchableOpacity
              key={plan.id}
              style={[
                styles.planCard,
                selectedPlan === plan.id && styles.selectedPlan,
                { borderColor: colors.border }
              ]}
              onPress={() => setSelectedPlan(plan.id)}
            >
              <View style={styles.planHeader}>
                <View style={styles.planIcon}>
                  <Shield size={24} color={colors.gradient[0]} />
                </View>
                <View style={styles.planInfo}>
                  <Text style={[styles.planName, { color: colors.text }]}>
                    {plan.name}
                  </Text>
                  <Text style={[styles.planPrice, { color: colors.gradient[0] }]}>
                    ${plan.price}/month
                  </Text>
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
            </TouchableOpacity>
          ))}

          <View style={styles.paymentMethods}>
            <Text style={[styles.paymentTitle, { color: colors.text }]}>
              Secure Payment Methods
            </Text>
            <View style={styles.paymentIcons}>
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
          </View>

          <ThemedButton
            title="Subscribe with Stripe"
            variant="secondary"
            fullWidth
            onPress={handleSubscribe}
            disabled={!selectedPlan || isProcessing}
            icon={<CreditCard size={20} color={colors.gradient[0]} />}
            iconPosition="left"
            buttonStyle={styles.subscribeButton}
          />
        </ThemedCard>

        {/* Device Connection */}
        <ThemedCard style={styles.section}>
          <View style={styles.sectionHeader}>
            <Smartphone size={24} color={colors.gradient[0]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Connect Your Device
            </Text>
          </View>

          <Text style={[styles.deviceDescription, { color: colors.textSecondary }]}>
            Connect your glucose monitor or CGM device to get real-time data and insights.
          </Text>

          <ThemedButton
            title="Connect Device"
            variant="outline"
            fullWidth
            onPress={() => router.push('/device-connection')}
            icon={<Smartphone size={20} color={colors.gradient[0]} />}
            iconPosition="left"
            buttonStyle={styles.deviceButton}
          />
        </ThemedCard>

        {/* Skip Option */}
        <TouchableOpacity
          style={styles.skipContainer}
          onPress={handleSkipPayment}
        >
          <Text style={[styles.skipText, { color: colors.textSecondary }]}>
            Skip for now
          </Text>
        </TouchableOpacity>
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
  },
  trialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  trialTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  trialDescription: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 20,
  },
  trialFeatures: {
    marginBottom: 20,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  featureText: {
    fontSize: 14,
    marginLeft: 8,
  },
  trialButton: {
    height: 56,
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
  planDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  planCard: {
    borderWidth: 2,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  selectedPlan: {
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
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
  paymentMethods: {
    marginTop: 20,
    marginBottom: 20,
  },
  paymentTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  paymentIcons: {
    flexDirection: 'row',
    gap: 20,
  },
  paymentIcon: {
    alignItems: 'center',
  },
  paymentText: {
    fontSize: 12,
    marginTop: 4,
  },
  subscribeButton: {
    height: 56,
  },
  deviceDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
  },
  deviceButton: {
    height: 56,
  },
  skipContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  skipText: {
    fontSize: 16,
    fontWeight: '500',
  },
}); 