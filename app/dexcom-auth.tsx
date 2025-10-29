import { useEffect } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

// Minimal handler for the custom scheme redirect (glucify://dexcom-auth).
// We don't render UI; we just immediately navigate back to where the auth flow started.
export default function DexcomAuthRedirect() {
  const params = useLocalSearchParams();

  useEffect(() => {
    // After a short tick, try to go back; if history is empty, send to profile
    const timer = setTimeout(() => {
      try {
        router.back();
      } catch {
        router.replace('/(tabs)/profile/integrations');
      }
    }, 10);
    return () => clearTimeout(timer);
  }, [params]);

  return <View />;
}

