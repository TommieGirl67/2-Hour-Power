import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { 
  User, 
  Heart, 
  CheckCircle, 
  AlertTriangle,
  CreditCard
} from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { ThemedButton } from '../components/common/ThemedButton';
import ThemedCard from '../components/common/ThemedCard';
import { router } from 'expo-router';
import { supabase } from '../services/supabase';

interface OnboardingData {
  firstName: string;
  lastName: string;
  diabetesType: 'type1' | 'type2' | null;
  acceptTerms: boolean;
  acceptPrivacy: boolean;
}

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const { user, updateUser } = useAuth();
  const [formData, setFormData] = useState<OnboardingData>({
    firstName: '',
    lastName: '',
    diabetesType: null,
    acceptTerms: false,
    acceptPrivacy: false,
  });

  const [focus, setFocus] = useState<string | null>(null);

  // Extract first and last name from user's display_name when component mounts
  useEffect(() => {
    console.log('User data:', user);
    console.log('User metadata:', user?.user_metadata);
    
    // Check multiple possible sources for the user's name
    let displayName = '';
    
    if (user?.user_metadata?.display_name) {
      displayName = user.user_metadata.display_name;
    } else if (user?.user_metadata?.full_name) {
      displayName = user.user_metadata.full_name;
    } else if (user?.user_metadata?.name) {
      displayName = user.user_metadata.name;
    } else if (user?.email) {
      // If no display name, try to extract from email
      const emailName = user.email.split('@')[0];
      displayName = emailName.charAt(0).toUpperCase() + emailName.slice(1);
    }
    
    if (displayName) {
      console.log('Extracted display name:', displayName);
      const nameParts = displayName.trim().split(' ');
      
      if (nameParts.length >= 2) {
        // If there are 2 or more parts, first part is firstName, rest is lastName
        const firstName = nameParts[0];
        const lastName = nameParts.slice(1).join(' ');
        
        console.log('Setting firstName:', firstName, 'lastName:', lastName);
        setFormData(prev => ({
          ...prev,
          firstName: firstName,
          lastName: lastName,
        }));
      } else if (nameParts.length === 1) {
        // If only one part, treat it as firstName
        console.log('Setting firstName:', nameParts[0]);
        setFormData(prev => ({
          ...prev,
          firstName: nameParts[0],
          lastName: '',
        }));
      }
    } else {
      console.log('No display name found, keeping default empty values');
    }
  }, [user]);

  const handleInputChange = (field: keyof OnboardingData, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleDiabetesTypeSelect = (type: 'type1' | 'type2') => {
    setFormData(prev => ({ ...prev, diabetesType: type }));
  };



  const handlePaymentPress = async () => {
    // Validate form before proceeding
    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      Alert.alert('Missing Information', 'Please enter your first and last name.');
      return;
    }

    if (!formData.diabetesType) {
      Alert.alert('Diabetes Type', 'Please select your diabetes type.');
      return;
    }

    try {
      // Step 1: Update user's display name in auth.users
      const displayName = `${formData.firstName.trim()} ${formData.lastName.trim()}`.trim();
      await updateUser({
        data: {
          display_name: displayName,
        },
      });

      // Step 2: Save diabetes type to user_diabetes_profiles table
      if (user?.id) {
        const { error: profileError } = await supabase
          .from('user_diabetes_profiles')
          .upsert({
            user_id: user.id,
            diabetes_type: formData.diabetesType,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });

        // if (profileError) {
        //   console.error('Error saving diabetes profile:', profileError);
        //   // Don't block the flow for this error
        // }
      }

      // Step 3: Navigate to payment page
      router.push({
        pathname: '/payment',
        params: { fromOnboarding: 'true' }
      });
    } catch (error) {
      console.error('Error saving user data:', error);
      Alert.alert('Error', 'Failed to save your information. Please try again.');
    }
  };



  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={colors.gradient as [string, string, ...string[]]}
        style={styles.header}
      >

        
        <Text style={styles.headerTitle}>Welcome to Glucify</Text>
        <Text style={styles.headerSubtitle}>
          Let's get to know you better to personalize your diabetes management experience.
        </Text>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Full Name */}
        <ThemedCard style={styles.section}>
          <View style={styles.sectionHeader}>
            <User size={24} color={colors.gradient[0]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Full Name
            </Text>
          </View>

          <View style={styles.nameRow}>
            <View style={[styles.inputGroup, styles.inputHalf]}>
              <View style={[styles.inputContainer, focus === 'firstName' && styles.inputContainerFocused]}>
                <User size={22} color={focus === 'firstName' ? colors.gradient[0] : "#888"} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="First Name"
                  placeholderTextColor="#aaa"
                  value={formData.firstName}
                  onChangeText={(text) => handleInputChange('firstName', text)}
                  onFocus={() => setFocus('firstName')}
                  onBlur={() => setFocus(null)}
                  autoCapitalize="words"
                  autoFocus={true}
                  returnKeyType="next"
                />
              </View>
            </View>
            
            <View style={styles.nameSpacer} />
            
            <View style={[styles.inputGroup, styles.inputHalf]}>
              <View style={[styles.inputContainer, focus === 'lastName' && styles.inputContainerFocused]}>
                <User size={22} color={focus === 'lastName' ? colors.gradient[0] : "#888"} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Last Name"
                  placeholderTextColor="#aaa"
                  value={formData.lastName}
                  onChangeText={(text) => handleInputChange('lastName', text)}
                  onFocus={() => setFocus('lastName')}
                  onBlur={() => setFocus(null)}
                  autoCapitalize="words"
                  returnKeyType="done"
                />
              </View>
            </View>
          </View>
        </ThemedCard>

        {/* Diabetes Type Selection */}
        <ThemedCard style={styles.section}>
          <View style={styles.sectionHeader}>
            <Heart size={24} color={colors.gradient[0]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Diabetes Type
            </Text>
          </View>

          <View style={styles.diabetesTypeContainer}>
            <TouchableOpacity
              style={[
                styles.diabetesTypeButton,
                formData.diabetesType === 'type1' && styles.selectedType,
                { borderColor: colors.border }
              ]}
              onPress={() => handleDiabetesTypeSelect('type1')}
            >
              <View style={styles.typeContent}>
                <Text style={[styles.typeTitle, { color: colors.text }]}>
                  Type 1 Diabetes
                </Text>
                <Text style={[styles.typeDescription, { color: colors.textSecondary }]}>
                  Insulin-dependent diabetes
                </Text>
              </View>
              {formData.diabetesType === 'type1' && (
                <CheckCircle size={24} color={colors.gradient[0]} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.diabetesTypeButton,
                formData.diabetesType === 'type2' && styles.selectedType,
                { borderColor: colors.border },
                { opacity: 0.5 } // Make Type 2 appear disabled
              ]}
              onPress={() => {
                // Type 2 is not selectable - show coming soon message
                Alert.alert(
                  'Coming Soon',
                  'Type 2 Diabetes support is coming soon. For now, please select Type 1 Diabetes.',
                  [{ text: 'OK' }]
                );
              }}
              disabled={true} // Disable Type 2 selection
            >
              <View style={styles.typeContent}>
                <Text style={[styles.typeTitle, { color: colors.text }]}>
                  Type 2 Diabetes
                </Text>
                <Text style={[styles.typeDescription, { color: colors.textSecondary }]}>
                  Coming Soon
                </Text>
                <View style={styles.comingSoonBadge}>
                  <AlertTriangle size={12} color="#FF6B35" />
                  <Text style={styles.comingSoonText}>Coming Soon</Text>
                </View>
              </View>
              {formData.diabetesType === 'type2' && (
                <CheckCircle size={24} color={colors.gradient[0]} />
              )}
            </TouchableOpacity>
          </View>
        </ThemedCard>

        {/* Agreements */}
        <ThemedCard style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Agreements
            </Text>
          </View>

          <View style={styles.agreementsContainer}>
            <TouchableOpacity
              style={styles.agreementRow}
              onPress={() => handleInputChange('acceptTerms', !formData.acceptTerms)}
            >
              <View
                style={[
                  styles.checkbox,
                  formData.acceptTerms && styles.checkboxChecked,
                  { borderColor: colors.border }
                ]}
              >
                {formData.acceptTerms && (
                  <CheckCircle size={16} color={colors.gradient[0]} />
                )}
              </View>
              <Text style={[styles.agreementText, { color: colors.text }]}>
                I accept the{' '}
                <Text style={[styles.linkText, { color: colors.gradient[0] }]}>
                  Terms of Service
                </Text>
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.agreementRow}
              onPress={() => handleInputChange('acceptPrivacy', !formData.acceptPrivacy)}
            >
              <View
                style={[
                  styles.checkbox,
                  formData.acceptPrivacy && styles.checkboxChecked,
                  { borderColor: colors.border }
                ]}
              >
                {formData.acceptPrivacy && (
                  <CheckCircle size={16} color={colors.gradient[0]} />
                )}
              </View>
              <Text style={[styles.agreementText, { color: colors.text }]}>
                I accept the{' '}
                <Text style={[styles.linkText, { color: colors.gradient[0] }]}>
                  Privacy Policy
                </Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ThemedCard>

        {/* Payment Section */}
        <ThemedCard style={styles.section}>
          <View style={styles.sectionHeader}>
            <CreditCard size={24} color={colors.gradient[0]} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Choose Your Plan
            </Text>
          </View>

          <Text style={[styles.paymentDescription, { color: colors.textSecondary }]}>
            Start with a free trial or choose a premium plan to unlock all features.
          </Text>

          <ThemedButton
            title="View Plans & Pricing"
            variant="secondary"
            fullWidth
            onPress={handlePaymentPress}
            disabled={!formData.acceptTerms || !formData.acceptPrivacy}
            icon={<CreditCard size={20} color={colors.gradient[0]} />}
            iconPosition="left"
            buttonStyle={styles.paymentButton}
          />
        </ThemedCard>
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
  inputGroup: {
    marginBottom: 16,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  nameSpacer: {
    width: 12,
  },
  inputHalf: {
    flex: 1,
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
  diabetesTypeContainer: {
    gap: 12,
  },
  diabetesTypeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderWidth: 2,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  selectedType: {
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  typeContent: {
    flex: 1,
  },
  typeTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  typeDescription: {
    fontSize: 14,
  },
  comingSoonBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  comingSoonText: {
    fontSize: 12,
    color: '#FF6B35',
    marginLeft: 4,
    fontWeight: '500',
  },
  paymentDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  paymentButton: {
    height: 48,
  },
  agreementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 8,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  checkboxChecked: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: '#10B981',
  },
  agreementText: {
    fontSize: 16,
    flex: 1,
    lineHeight: 22,
  },
  linkText: {
    fontWeight: '600',
  },
  agreementsContainer: {
    // Add any specific styles for the container if needed
  },
}); 