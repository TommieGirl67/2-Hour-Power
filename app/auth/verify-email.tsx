import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Animated, Dimensions, Keyboard } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../services/supabase';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { TrialService } from '../../services/TrialService';

const { width } = Dimensions.get('window');
const CODE_LENGTH = 6;

export default function VerifyEmail() {
  const [timeLeft, setTimeLeft] = useState(300);
  const [isResending, setIsResending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [code, setCode] = useState(Array(CODE_LENGTH).fill(''));
  const [resendCount, setResendCount] = useState(0);
  const inputRefs = useRef<(TextInput | null)[]>([]);
  const router = useRouter();
  const params = useLocalSearchParams();
  const email = params.email as string;
  const firstName = params.firstName as string;
  const lastName = params.lastName as string;
  const password = params.password as string;

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Auto-verify when all 6 digits are filled
  useEffect(() => {
    const codeStr = code.join('');
    if (codeStr.length === CODE_LENGTH && codeStr.split('').every((c) => c !== '')) {
      handleVerify(codeStr);
      Keyboard.dismiss();
    }
    // eslint-disable-next-line
  }, [code]);

  const shake = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleVerify = async (codeStr: string) => {
    if (isVerifying) return;
    setIsVerifying(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email,
        token: codeStr,
        type: 'email',
      });
      if (error) throw error;

      const displayName = `${firstName} ${lastName}`;
      const { error: displayNameError } = await supabase.auth.updateUser({
        data: {
          display_name: displayName,
        },
      });
      if (displayNameError) throw displayNameError;

      // Set the password for the user
      const { error: passwordError } = await supabase.auth.updateUser({ password });
      if (passwordError) throw passwordError;

      const { data: userData } = await supabase.auth.getUser();
      console.log('userData', userData);

      // Create trial for the new user
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const userId = session.user.id;
          const userEmail = session.user.email;
          const displayName = `${firstName} ${lastName}`;
          
          if (userId && userEmail) {
            // Create trial record in user_trials table
            const { error: trialError } = await supabase
              .from('user_trials')
              .insert({
                user_id: userId,
                email: userEmail,
                trial_start_date: new Date().toISOString(),
                trial_end_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), // 14 days from now
                is_active: true,
                is_beta_user: false,
                beta_user_number: null,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              });

            if (trialError) {
              console.warn('⚠️ Failed to create trial, but continuing with signup', trialError);
            } else {
              console.log('✅ Trial created for new user');
            }
          }
        }
      } catch (trialError) {
        console.warn('⚠️ Error creating trial:', trialError);
        // Don't fail signup if trial creation fails
      }
      
      router.replace('/onboarding');
      // Redirect to onboarding after successful verification
      // Alert.alert(
      //   'Email Verified!',
      //   'Your account has been created successfully. Let\'s set up your profile.',
      //   [
      //     {
      //       text: 'Continue',
      //       onPress: () => router.replace('/onboarding')
      //     }
      //   ]
      // );
      
      
    } catch (error) {
      shake();
      setCode(Array(CODE_LENGTH).fill(''));
      Alert.alert('Error', error instanceof Error ? error.message : String(error));
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendCode = async () => {
    if (isResending || timeLeft > 0) return;
    
    // Check resend limit
    if (resendCount >= 3) {
      Alert.alert(
        'Resend Limit Reached',
        'You have reached the maximum number of resend attempts. Please go back to sign up.',
        [
          {
            text: 'Go to Sign Up',
            onPress: () => router.replace('/auth/sign-up')
          }
        ]
      );
      return;
    }
    
    setIsResending(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: 'glucify://auth/verify-email',
        },
      });

      if (error) throw error;

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeLeft(120);
      setResendCount(prev => prev + 1);
      Alert.alert('Success', 'Verification code resent!');
    } catch (error) {
      shake();
      Alert.alert('Error', error instanceof Error ? error.message : String(error));
    } finally {
      setIsResending(false);
    }
  };

  const handleChange = (text: string, idx: number) => {
    if (!/^[0-9]?$/.test(text)) return;
    const newCode = [...code];
    newCode[idx] = text;
    setCode(newCode);

    if (text && idx < CODE_LENGTH - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
    if (!text && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, idx: number) => {
    if (e.nativeEvent.key === 'Backspace' && !code[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  return (
    <LinearGradient
      colors={['#e0eafc', '#cfdef3', '#f9f9f9']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.container}
    >
      <Animated.View
        style={[
          styles.card,
          {
            opacity: fadeAnim,
            transform: [
              { scale: scaleAnim },
              { translateX: shakeAnim }
            ],
          },
        ]}
      >
        <View style={styles.iconContainer}>
          <MaterialIcons name="mark-email-read" size={48} color="#4c669f" />
        </View>

        <Text style={styles.title}>Verify Your Email</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code sent to{'\n'}
          <Text style={styles.emailText}>{email}</Text>
        </Text>

        <View style={styles.codeRow}>
          {Array(CODE_LENGTH).fill(0).map((_, idx) => (
            <TextInput
              key={idx}
              ref={(ref) => { inputRefs.current[idx] = ref; }}
              style={[
                styles.codeBox,
                code[idx] ? styles.codeBoxFilled : null,
                isVerifying && styles.codeBoxDisabled,
              ]}
              keyboardType="number-pad"
              maxLength={1}
              value={code[idx]}
              onChangeText={text => handleChange(text, idx)}
              onKeyPress={e => handleKeyPress(e, idx)}
              textAlign="center"
              editable={!isVerifying}
              autoFocus={idx === 0}
            />
          ))}
        </View>

        <View style={styles.timerContainer}>
          <MaterialIcons
            name="timer"
            size={20}
            color={timeLeft > 0 ? '#4c669f' : '#666'}
          />
          <Text style={[
            styles.timer,
            timeLeft === 0 && styles.timerExpired
          ]}>
            {timeLeft > 0 ? formatTime(timeLeft) : 'Code expired'}
          </Text>
          {resendCount > 0 && (
            <Text style={styles.resendCount}>
              ({3 - resendCount} attempts left)
            </Text>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.resendButton,
            (timeLeft > 0 || isResending || resendCount >= 3) && styles.resendButtonDisabled
          ]}
          onPress={handleResendCode}
          disabled={timeLeft > 0 || isResending || resendCount >= 3}
        >
          <Text style={[
            styles.resendButtonText,
            (timeLeft > 0 || isResending || resendCount >= 3) && styles.resendButtonTextDisabled
          ]}>
            {isResending ? 'Sending...' : resendCount >= 3 ? 'Limit Reached' : 'Resend Code'}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  iconContainer: {
    alignSelf: 'center',
    backgroundColor: 'rgba(76, 102, 159, 0.08)',
    borderRadius: 40,
    padding: 16,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  emailText: {
    color: '#4c669f',
    fontWeight: '600',
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 24,
  },
  codeBox: {
    width: 48,
    height: 56,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
    color: '#222',
    textAlign: 'center',
    marginHorizontal: 4,
    shadowColor: '#4c669f',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  codeBoxFilled: {
    borderColor: '#4c669f',
    backgroundColor: '#f0f4ff',
  },
  codeBoxDisabled: {
    backgroundColor: '#f3f3f3',
    color: '#aaa',
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  timer: {
    marginLeft: 8,
    fontSize: 16,
    color: '#4c669f',
    fontWeight: '600',
  },
  timerExpired: {
    color: '#666',
  },
  resendButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  resendButtonDisabled: {
    opacity: 0.5,
  },
  resendButtonText: {
    color: '#4c669f',
    fontSize: 16,
    fontWeight: '600',
  },
  resendButtonTextDisabled: {
    color: '#666',
  },
  resendCount: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    textAlign: 'center',
  },
}); 