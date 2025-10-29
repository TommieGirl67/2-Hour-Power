import React, { useState, useRef } from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet, Alert, Image, Animated, KeyboardAvoidingView, Platform, ScrollView, Dimensions } from 'react-native';
import { router, Link } from 'expo-router';
import { User, Mail, Lock, Eye, EyeOff, Sparkles, Shield, Zap } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { ThemedTextInput } from '../../components/common/ThemedTextInput';
import ThemedCard from '../../components/common/ThemedCard';
import { ThemedButton } from '../../components/common/ThemedButton';

function validateEmail(email: string) {
  // Simple email regex
  return /\S+@\S+\.\S+/.test(email);
}

function validatePassword(password: string) {
  // At least 6 characters
  return password.length >= 6;
}

export default function SignUp() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [email, setEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const { signUpWithGoogle } = useAuth();
  const { colors, isDark } = useTheme();

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleSignUp = async () => {
    if (!firstName.trim() || !lastName.trim() || !password.trim() || !email.trim()) {
      shake();
      Alert.alert('All fields are required');
      return;
    }
    if (!validateEmail(email)) {
      shake();
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }
    if (!validatePassword(password)) {
      shake();
      Alert.alert('Invalid Password', 'Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      shake();
      Alert.alert('Passwords do not match', 'Please make sure your passwords match.');
      return;
    }

    try {
      await supabase.auth.signInWithOtp({ email });
      router.push({
        pathname: '/auth/verify-email',
        params: { email, firstName, lastName, password }
      });
    } catch (error) {
      shake();
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert('Error', message);
    }
  };

  const handleGoogleSignUp = async () => {
    try {
      await signUpWithGoogle();
    } catch (error) {
      shake();
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert('Error', message);
    }
  };

  return (
    <LinearGradient
      colors={['#FF6B6B', '#FF8E53', '#FF6B35']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.gradientBg}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContainer} 
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={[
            styles.glassCard,
            { transform: [{ translateX: shakeAnim }] }
          ]}>
            {/* Floating Elements */}
            <View style={styles.floatingElements}>
              <Animated.View style={[styles.floatingIcon, { top: 20, left: 20 }]}>
                <Sparkles size={24} color="rgba(255,255,255,0.3)" />
              </Animated.View>
              <Animated.View style={[styles.floatingIcon, { top: 60, right: 30 }]}>
                <Shield size={20} color="rgba(255,255,255,0.2)" />
              </Animated.View>
              <Animated.View style={[styles.floatingIcon, { bottom: 40, left: 40 }]}>
                <Zap size={18} color="rgba(255,255,255,0.25)" />
              </Animated.View>
            </View>



            {/* Header */}
            <View style={styles.headerSection}>
              <Text style={styles.title}>Create Account</Text>
              <Text style={styles.subtitle}>Join Glucify to start managing your diabetes with AI</Text>
            </View>

            {/* Form Section */}
            <View style={styles.formSection}>
                             {/* Name Row */}
               <View style={styles.nameRow}>
                 <View style={[styles.inputGroup, styles.inputHalf]}>
                   <View style={[styles.inputContainer, focus === 'firstName' && styles.inputContainerFocused]}>
                     <User size={22} color={focus === 'firstName' ? "#FF6B35" : "#888"} style={styles.inputIcon} />
                     <TextInput
                       style={styles.input}
                       placeholder="First Name"
                       placeholderTextColor="#aaa"
                       value={firstName}
                       onChangeText={setFirstName}
                       onFocus={() => setFocus('firstName')}
                       onBlur={() => setFocus(null)}
                       autoCapitalize="words"
                     />
                   </View>
                 </View>
                 
                 <View style={styles.spacer} />
                 
                 <View style={[styles.inputGroup, styles.inputHalf]}>
                   <View style={[styles.inputContainer, focus === 'lastName' && styles.inputContainerFocused]}>
                     <User size={22} color={focus === 'lastName' ? "#FF6B35" : "#888"} style={styles.inputIcon} />
                     <TextInput
                       style={styles.input}
                       placeholder="Last Name"
                       placeholderTextColor="#aaa"
                       value={lastName}
                       onChangeText={setLastName}
                       onFocus={() => setFocus('lastName')}
                       onBlur={() => setFocus(null)}
                       autoCapitalize="words"
                     />
                   </View>
                 </View>
               </View>

               {/* Email Input */}
               <View style={styles.inputGroup}>
                 <View style={[styles.inputContainer, focus === 'email' && styles.inputContainerFocused]}>
                   <Mail size={22} color={focus === 'email' ? "#FF6B35" : "#888"} style={styles.inputIcon} />
                   <TextInput
                     style={styles.input}
                     placeholder="Email"
                     placeholderTextColor="#aaa"
                     value={email}
                     onChangeText={setEmail}
                     autoCapitalize="none"
                     keyboardType="email-address"
                     onFocus={() => setFocus('email')}
                     onBlur={() => setFocus(null)}
                   />
                 </View>
               </View>

               {/* Password Input */}
               <View style={styles.inputGroup}>
                 <View style={[styles.inputContainer, focus === 'password' && styles.inputContainerFocused]}>
                   <Lock size={22} color={focus === 'password' ? "#FF6B35" : "#888"} style={styles.inputIcon} />
                   <TextInput
                     style={styles.input}
                     placeholder="Password"
                     placeholderTextColor="#aaa"
                     value={password}
                     onChangeText={setPassword}
                     secureTextEntry={!showPassword}
                     onFocus={() => setFocus('password')}
                     onBlur={() => setFocus(null)}
                   />
                   <TouchableOpacity 
                     onPress={() => setShowPassword(!showPassword)} 
                     style={styles.eyeIcon}
                   >
                     {showPassword ? (
                       <EyeOff size={20} color="#888" />
                     ) : (
                       <Eye size={20} color="#888" />
                     )}
                   </TouchableOpacity>
                 </View>
               </View>

               {/* Confirm Password Input */}
               <View style={styles.inputGroup}>
                 <View style={[styles.inputContainer, focus === 'confirmPassword' && styles.inputContainerFocused]}>
                   <Lock size={22} color={focus === 'confirmPassword' ? "#FF6B35" : "#888"} style={styles.inputIcon} />
                   <TextInput
                     style={styles.input}
                     placeholder="Confirm Password"
                     placeholderTextColor="#aaa"
                     value={confirmPassword}
                     onChangeText={setConfirmPassword}
                     secureTextEntry={!showConfirmPassword}
                     onFocus={() => setFocus('confirmPassword')}
                     onBlur={() => setFocus(null)}
                   />
                   <TouchableOpacity 
                     onPress={() => setShowConfirmPassword(!showConfirmPassword)} 
                     style={styles.eyeIcon}
                   >
                     {showConfirmPassword ? (
                       <EyeOff size={20} color="#888" />
                     ) : (
                       <Eye size={20} color="#888" />
                     )}
                   </TouchableOpacity>
                 </View>
               </View>
            </View>

                         {/* Buttons Section */}
             <View style={styles.buttonsSection}>
               <TouchableOpacity
                 style={styles.primaryButton}
                 onPress={handleSignUp}
                 activeOpacity={0.85}
               >
                 <Text style={styles.primaryButtonText}>Create Account</Text>
               </TouchableOpacity>

               <View style={styles.dividerRow}>
                 <View style={styles.divider} />
                 <Text style={styles.orText}>or</Text>
                 <View style={styles.divider} />
               </View>

               <TouchableOpacity
                 style={styles.googleButton}
                 onPress={handleGoogleSignUp}
                 activeOpacity={0.85}
               >
                 <User size={22} color="#fff" style={{ marginRight: 10 }} />
                 <Text style={styles.googleButtonText}>Sign up with Google</Text>
               </TouchableOpacity>
             </View>

                         {/* Footer */}
             <View style={styles.row}>
               <Text style={styles.rowText}>Already have an account?</Text>
               <TouchableOpacity 
                 onPress={() => {
                   console.log('Sign in link pressed');
                   console.log('Current route:', router.canGoBack());
                   // Use the exact same navigation method as sign-in page
                   router.push('/auth/sign-in');
                 }}
                 activeOpacity={0.7}
                 style={{ padding: 8, minHeight: 44 }}
                 hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                 delayPressIn={0}
                 pressRetentionOffset={{ top: 20, left: 20, bottom: 20, right: 20 }}
                 onPressIn={() => console.log('Press started')}
                 onPressOut={() => console.log('Press ended')}
                 accessible={true}
                 accessibilityRole="button"
                 accessibilityLabel="Sign in link"
               >
                 <Text style={styles.link}> Sign In</Text>
               </TouchableOpacity>
             </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientBg: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  glassCard: {
    width: '92%',
    maxWidth: 400,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 28,
    padding: 32,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
    alignItems: 'stretch',
    position: 'relative',
    overflow: 'hidden',
  },
  floatingElements: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  floatingIcon: {
    position: 'absolute',
    zIndex: 1,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 24,
    zIndex: 2,
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  logo: {
    width: 70,
    height: 70,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 32,
    zIndex: 2,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1f2937',
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  formSection: {
    zIndex: 2,
  },
  nameRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputHalf: {
    flex: 1,
  },
  spacer: {
    width: 16,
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
  eyeIcon: {
    padding: 4,
  },
  buttonsSection: {
    marginTop: 8,
    zIndex: 2,
  },
  primaryButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 25,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 18,
    shadowColor: '#FF6B35',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 10,
  },
  divider: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#E0E0E0',
    borderRadius: 1,
  },
  orText: {
    marginHorizontal: 10,
    color: '#aaa',
    fontWeight: 'bold',
    fontSize: 15,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DB4437',
    borderRadius: 25,
    borderWidth: 1.5,
    borderColor: '#DB4437',
    paddingVertical: 12,
    marginTop: 10,
    marginBottom: 18,
    shadowColor: '#DB4437',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  googleButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'baseline',
    marginTop: 12,
  },
  rowText: {
    color: '#666',
    fontSize: 16,
  },
  link: {
    color: '#FF6B35',
    fontWeight: 'bold',
    fontSize: 16,
  },
});