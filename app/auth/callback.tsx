import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { supabase } from '../../services/supabase';

export default function AuthCallback() {
  const router = useRouter();

  useEffect(() => {
    console.log("AuthCallback , AuthCallback");
    // Supabase will handle the session automatically
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        router.replace('/(tabs)');
      } else {
        router.replace('/auth/sign-in');
      }
    });
  }, []);

  return null;
}
