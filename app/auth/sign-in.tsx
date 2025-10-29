import React, { useState, useRef } from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet, Alert, Animated, KeyboardAvoidingView, Platform } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { router } from 'expo-router';
import { MaterialIcons, FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

function validateEmail(email: string) {
  return /\S+@\S+\.\S+/.test(email);
}

export default function SignIn() {
  const [email, setEmail] = useState('') ;
  const [password, setPassword] = useState('');
  const [focus, setFocus] = useState<'email' | 'password' | null>(null);
  const { signInWithEmail, signInWithGoogle } = useAuth();
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleSignIn = async () => {
    if (!validateEmail(email)) {
      shake();
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }
    if (!password) {
      shake();
      Alert.alert('Missing Password', 'Please enter your password.');
      return;
    }
    try {
      await signInWithEmail(email, password);
      
      
    } catch (error) {
      shake();
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert('Error', message);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle();
      // Note: For Google sign-in, the trial check will be handled in AuthContext
      // after the OAuth redirect completes
    } catch (error) {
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
        style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
      >
        <Animated.View style={[
          styles.glassCard,
          { transform: [{ translateX: shakeAnim }] }
        ]}>
          <View style={styles.logoWrap}>
            <View style={styles.logoCircle}>
              <View style={styles.logoInner} />
            </View>
          </View>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Sign in to continue your diabetes journey</Text>

          <View style={[
            styles.inputContainer,
            focus === 'email' && styles.inputContainerFocused
          ]}>
            <MaterialIcons name="email" size={22} color={focus === 'email' ? "#FF6B35" : "#888"} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholderTextColor="#aaa"
              onFocus={() => setFocus('email')}
              onBlur={() => setFocus(null)}
            />
          </View>

          <View style={[
            styles.inputContainer,
            focus === 'password' && styles.inputContainerFocused
          ]}>
            <MaterialIcons name="lock" size={22} color={focus === 'password' ? "#FF6B35" : "#888"} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholderTextColor="#aaa"
              onFocus={() => setFocus('password')}
              onBlur={() => setFocus(null)}
            />
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.primaryButton}
            onPress={handleSignIn}
          >
            <Text style={styles.primaryButtonText}>Sign In</Text>
          </TouchableOpacity>

          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.orText}>or</Text>
            <View style={styles.divider} />
          </View>

          <TouchableOpacity 
            style={styles.googleButton} 
            onPress={handleGoogleSignIn} 
            activeOpacity={0.85}
          >
            <FontAwesome name="google" size={22} color="#fff" style={{ marginRight: 10 }} />
            <Text style={styles.googleButtonText}>Sign In with Google</Text>
          </TouchableOpacity>

          <View style={styles.row}>
            <Text style={styles.rowText}>Don't have an account?</Text>
            <TouchableOpacity onPress={() => router.push('/auth/sign-up')}>
              <Text style={styles.link}> Sign Up</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>        
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientBg: {
    flex: 1,
  },
  glassCard: {
    width: '92%',
    maxWidth: 400,
    backgroundColor: 'rgba(255,255,255,0.98)',
    borderRadius: 32,
    padding: 32,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 12 },
    elevation: 16,
    alignItems: 'stretch',
    backdropFilter: 'blur(12px)', // web only, but looks good in Expo web
  },
  logoWrap: {
    alignSelf: 'center',
    marginBottom: 20,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#C0C0C0',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  logoInner: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2c2c2c',
    marginBottom: 6,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 28,
    textAlign: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 14,
    marginBottom: 18,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    // transition: 'border-color 0.2s',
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