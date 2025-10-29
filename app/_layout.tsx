// Import polyfills first
import '../polyfills/structuredClone';

// Test environment configuration
import { testEnvironmentConfiguration } from '../utils/testEnv';

import { useFrameworkReady } from '../hooks/useFrameworkReady';
import { HealthDataProvider } from '../contexts/HealthDataContext';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { ThemeProvider } from '../contexts/ThemeContext';
import { NightscoutProvider } from '../contexts/NightscoutContext';
import { PaymentProvider } from '../contexts/PaymentContext';
import { TrialProvider } from '../contexts/TrialContext';
import { TrialGuard } from '../components/TrialGuard';
import { Slot, useRouter, useSegments } from 'expo-router';
import { useEffect, useState } from 'react';
import { DiabetesProfileProvider } from '../contexts/DiabetesProfileContext';
import { StatusBar } from 'react-native';
import { CustomSplashScreen } from '../components/CustomSplashScreen';

// Test environment configuration on app start
if (__DEV__) {
  testEnvironmentConfiguration();
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const inAuthGroup = segments[0] === 'auth';
    if (!session && !inAuthGroup) {
      router.replace('/auth/sign-in');
    } 
    // else if (session && inAuthGroup) {
    //   router.replace('/(tabs)');
    // }
  }, [session, loading, segments]);

  return children;
}

export default function RootLayout() {
  useFrameworkReady();
  const [isSplashVisible, setIsSplashVisible] = useState(true);

  const handleSplashFinish = () => {
    setIsSplashVisible(false);
  };

  return (
    <ThemeProvider>
      <AuthProvider>
        <DiabetesProfileProvider>
          <HealthDataProvider>
            <NightscoutProvider>
              <PaymentProvider>
                <TrialProvider>
                  <AuthGate>
                    <TrialGuard>
                      <Slot />
                    </TrialGuard>
                  </AuthGate>
                </TrialProvider>
              </PaymentProvider>
            </NightscoutProvider>
          </HealthDataProvider>
        </DiabetesProfileProvider>
      </AuthProvider>
      <StatusBar hidden={true} />
      {isSplashVisible && <CustomSplashScreen onFinish={handleSplashFinish} />}
    </ThemeProvider>
  );
}