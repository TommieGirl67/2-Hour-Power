import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  TextInput,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { 
  CreditCard, 
  ArrowLeft,
  Lock,
  Shield,
  CheckCircle,
  User,
  Mail
} from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { usePayment } from '../contexts/PaymentContext';
import { ThemedButton } from '../components/common/ThemedButton';
import ThemedCard from '../components/common/ThemedCard';
import { router, useLocalSearchParams } from 'expo-router';
import { PaymentService } from '../services/PaymentService';
import { supabase } from '../services/supabase';
import { StripeProvider, CardField, useStripe } from '../lib/stripe';

interface PaymentForm {
  cardNumber: string;
  expiryDate: string;
  cvv: string;
  cardholderName: string;
  email: string;
}

export default function StripePaymentScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { createSubscription } = usePayment();
  const stripe = useStripe();
  const [formData, setFormData] = useState<PaymentForm>({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: '',
    email: user?.email || '',
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const [cardComplete, setCardComplete] = useState(false);
  const params = useLocalSearchParams();
  const planId = params.planId as string;
  const planName = params.planName as string;

  // Check if user is beta user (for now, consider all users as beta for testing)
  const isBetaUser = true; // user?.user_metadata?.is_beta_user || true;

  // Get plan details based on planId
  const getPlanDetails = () => {
    switch (planId) {
      case 'beta-monthly':
        return {
          name: 'Beta Monthly',
          price: 9.99,
          period: 'monthly'
        };
      case 'beta-yearly':
        return {
          name: 'Beta Yearly',
          price: 95.90,
          period: 'yearly'
        };
      case 'regular-monthly':
        return {
          name: 'Regular Monthly',
          price: 24.99,
          period: 'monthly'
        };
      case 'regular-yearly':
        return {
          name: 'Regular Yearly',
          price: 239.90,
          period: 'yearly'
        };
      default:
        return {
          name: 'Premium Plan',
          price: isBetaUser ? 9.99 : 24.99,
          period: 'monthly'
        };
    }
  };

  const planDetails = getPlanDetails();

  const handleInputChange = (field: keyof PaymentForm, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleBack = () => {
    router.back();
  };

  // Validation helpers for non-card fields (Card captured by CardField)

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validateForm = () => {
    if (!formData.cardholderName.trim()) {
      Alert.alert('Error', 'Please enter the cardholder name.');
      return false;
    }
    if (!formData.email.trim()) {
      Alert.alert('Error', 'Please enter your email address.');
      return false;
    }
    if (!validateEmail(formData.email)) {
      Alert.alert('Error', 'Please enter a valid email address.');
      return false;
    }
    return true;
  };

  const handlePayment = async () => {
    if (!validateForm()) return;

    setIsProcessing(true);
    try {
      if (!cardComplete) {
        Alert.alert('Error', 'Please enter valid card details.');
        return;
      }

      // Create a real PaymentMethod using CardField
      const { paymentMethod, error } = await stripe.createPaymentMethod({
        paymentMethodType: 'Card',
        paymentMethodData: {
          billingDetails: {
            name: formData.cardholderName,
            email: formData.email,
          },
        },
      });

      if (error || !paymentMethod?.id) {
        Alert.alert('Payment Error', error?.message || 'Failed to create payment method');
        return;
      }

      // Create subscription through backend with real paymentMethodId
      await PaymentService.createSubscription({
        planId: planId,
        paymentMethodId: paymentMethod.id,
      });

      // Update user_trials table with payment information and trial dates
      if (user?.id && user?.email) {
        try {
          // Update trial record to reflect subscription start
          const { error: trialUpdateError } = await supabase
            .from('user_trials')
            .upsert({
              user_id: user.id,
              email: user.email,
              trial_start_date: new Date().toISOString(),
              trial_end_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year from now
              is_active: true,
              is_beta_user: false,
              beta_user_number: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            });

          if (trialUpdateError) {
            console.error('Error updating trial table:', trialUpdateError);
          } else {
            console.log('✅ Updated trial table with payment information');
          }
        } catch (trialError) {
          // Log error but don't fail the payment
          console.error('Error updating trial record:', trialError);
        }
      }

      Alert.alert(
        'Payment Successful!',
        `Your ${planDetails.name} subscription has been activated. Welcome to Glucify Premium!`,
        [{ text: 'Continue', onPress: () => router.replace('/(tabs)/dashboard') }]
      );
    } catch (error) {
      console.error('Payment error:', error);
      Alert.alert('Payment Failed', 'There was an error processing your payment. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Card formatting helpers removed (CardField handles this)

  return (
    <StripeProvider publishableKey={process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || (process.env.EXPO_PUBLIC_stripePublishableKey as string) || ''}>
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={colors.gradient as [string, string, ...string[]]}
        style={styles.header}
      >
        <TouchableOpacity 
          style={styles.backButton}
          onPress={handleBack}
        >
          <ArrowLeft size={24} color="#FFFFFF" />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>Payment Information</Text>
        <Text style={styles.headerSubtitle}>
          Complete your subscription to {planDetails.name}
        </Text>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Plan Summary */}
        <ThemedCard style={styles.section}>
          <View style={styles.planSummary}>
            <View style={styles.planInfo}>
              <Text style={[styles.planName, { color: colors.text }]}>
                {planDetails.name}
              </Text>
              <Text style={[styles.planPrice, { color: colors.gradient[0] }]}>
                ${planDetails.price}/{planDetails.period === 'yearly' ? 'year' : 'month'}
              </Text>
            </View>
            <CheckCircle size={24} color={colors.gradient[0]} />
          </View>
        </ThemedCard>

        {/* Payment Form */}
        <ThemedCard style={styles.section}>
          <View style={styles.sectionHeader}>
            <CreditCard size={24} color={colors.gradient[0]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Payment Details
            </Text>
          </View>

          <View style={styles.formContainer}>
            {/* Stripe CardField */}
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
              onCardChange={(details) => setCardComplete(!!details.complete)}
            />

            {/* Cardholder Name */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.text }]}>
                Cardholder Name
              </Text>
              <View style={[styles.inputContainer, focus === 'cardholderName' && styles.inputContainerFocused]}>
                <User size={22} color={focus === 'cardholderName' ? colors.gradient[0] : "#888"} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="John Doe"
                  placeholderTextColor="#aaa"
                  value={formData.cardholderName}
                  onChangeText={(text) => handleInputChange('cardholderName', text)}
                  onFocus={() => setFocus('cardholderName')}
                  onBlur={() => setFocus(null)}
                  autoCapitalize="words"
                  returnKeyType="next"
                />
              </View>
            </View>

            {/* Email */}
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.text }]}>
                Email Address
              </Text>
              <View style={[styles.inputContainer, focus === 'email' && styles.inputContainerFocused]}>
                <Mail size={22} color={focus === 'email' ? colors.gradient[0] : "#888"} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="john@example.com"
                  placeholderTextColor="#aaa"
                  value={formData.email}
                  onChangeText={(text) => handleInputChange('email', text)}
                  onFocus={() => setFocus('email')}
                  onBlur={() => setFocus(null)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  returnKeyType="done"
                />
              </View>
            </View>
          </View>
        </ThemedCard>

        {/* Security Info */}
        <ThemedCard style={styles.section}>
          <View style={styles.securityHeader}>
            <Lock size={20} color={colors.gradient[0]} />
            <Text style={[styles.securityTitle, { color: colors.text }]}>
              Secure Payment
            </Text>
          </View>
          
          <View style={styles.securityFeatures}>
            <View style={styles.securityFeature}>
              <Shield size={16} color={colors.gradient[0]} />
              <Text style={[styles.securityText, { color: colors.textSecondary }]}>
                PCI DSS compliant
              </Text>
            </View>
            <View style={styles.securityFeature}>
              <Lock size={16} color={colors.gradient[0]} />
              <Text style={[styles.securityText, { color: colors.textSecondary }]}>
                End-to-end encryption
              </Text>
            </View>
            <View style={styles.securityFeature}>
              <CheckCircle size={16} color={colors.gradient[0]} />
              <Text style={[styles.securityText, { color: colors.textSecondary }]}>
                Secure payment processing
              </Text>
            </View>
          </View>
        </ThemedCard>
      </ScrollView>

      {/* Payment Button */}
      <View style={styles.footer}>
        <ThemedButton
          title={isProcessing ? "Processing Payment..." : "Complete Payment"}
          variant="primary"
          fullWidth
          onPress={handlePayment}
          disabled={isProcessing}
          icon={<CreditCard size={20} color="#FFFFFF" />}
          iconPosition="left"
          buttonStyle={styles.paymentButton}
        />
      </View>
    </SafeAreaView>
    </StripeProvider>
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
  planSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  formContainer: {
    gap: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  inputHalf: {
    flex: 1,
  },
  spacer: {
    width: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 14,
    marginBottom: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  inputContainerFocused: {
    borderColor: '#FF6B35',
    backgroundColor: '#FFF5F3',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 48,
    fontSize: 16,
    color: '#222',
  },
  securityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  securityTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  securityFeatures: {
    gap: 12,
  },
  securityFeature: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  securityText: {
    fontSize: 14,
    marginLeft: 8,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 20,
  },
  paymentButton: {
    height: 56,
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