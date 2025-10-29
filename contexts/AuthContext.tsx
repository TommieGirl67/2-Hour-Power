import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Google from 'expo-auth-session/providers/google'
import { router } from 'expo-router';

type AuthContextType = {
  session: Session | null;
  user: SupabaseUser | null;
  loading: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signUpWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (data: { [key: string]: any }) => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: "832054741795-8rfp3qs26ca46n43j069rrc55v8gk21i.apps.googleusercontent.com",
    iosClientId: "832054741795-g3kteft2v81r9uetlp0irmldg23o517o.apps.googleusercontent.com",
    androidClientId: "832054741795-ppp82qj4p38i6gq9ilhkukn1kl7s754d.apps.googleusercontent.com",
    redirectUri: "com.glucify.app:/oauth2redirect/google",
    selectAccount: true,
    scopes: ["profile", "email"],
  });

  useEffect(() => {
    if (response?.type === "success") {
      // AsyncStorage.setItem("accessToken", resssponse.params.access_token);
      const { id_token } = response.params;
      signInWithIdToken(id_token);
    } else if (response?.type === "error" || response?.type === "dismiss") {
      setLoading(false);
      console.error("Error Google Login");
    }
  }, [response]);

  const signInWithIdToken = async (id_token: string) => {
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: "google",
      token: id_token,
    });
    if (error) {
      console.error("Error signing in with Google:", error);
    }
  }

  // Handle trial status checking for users (only check, don't create)
  const handleTrialForUser = async (user: SupabaseUser) => {
    try {
      console.log('🔍 Checking trial status for user:', user.email);
      
      // Check if user has a trial in user_trials table
      const { data: trialData, error } = await supabase
        .from('user_trials')
        .select('*')
        .eq('user_id', user.id)
        .single();
      
      if (trialData) {
        console.log('✅ User has an active trial:', trialData);
      } else {
        console.log('ℹ️ No trial found for user:', user.email);
        // Note: Trials are only created after email verification, not during sign-in
      }
    } catch (error) {
      console.error('❌ Error checking trial status for user:', error);
      // Don't throw error to avoid breaking authentication flow
    }
  };

  useEffect(() => {
    // Check active sessions and subscribe to auth changes
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      
      // If user is authenticated, check/create trial
      if (session?.user) {
        handleTrialForUser(session.user);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      // Handle different auth events
      if (session?.user) {
        if (event === 'SIGNED_IN') {
          try {
            // Determine navigation based on user_trials presence and status
            const { data: trialData, error: trialErr } = await supabase
              .from('user_trials')
              .select('*')
              .eq('user_id', session.user.id)
              .single();

            if (trialData) {
              const trialEndDate = new Date(trialData.trial_end_date);
              const daysRemaining = Math.ceil((trialEndDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
              if (daysRemaining > 0 && trialData.is_active) {
                console.log('✅ Google sign-in: existing registered user with active trial → dashboard');
                router.replace('/(tabs)/dashboard');
              } else {
                console.log('ℹ️ Google sign-in: user registered but trial expired/inactive → onboarding');
                router.replace('/onboarding');
              }
            } else if (trialErr && trialErr.code !== 'PGRST116') {
              console.error('Error checking user_trials on Google sign-in:', trialErr);
              // Safe default: onboarding for unregistered
              router.replace('/onboarding');
            } else {
              console.log('🆕 Google sign-in: new user (no user_trials) → onboarding');
              router.replace('/onboarding');
            }
          } catch (navErr) {
            console.error('Navigation error after Google sign-in:', navErr);
          }
        } else if (event === 'TOKEN_REFRESHED') {
          // Handle token refresh for existing sessions
          await handleTrialForUser(session.user);
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    
    // After successful sign-in, check trial status (but don't create)
    if (data.user) {
      await handleTrialForUser(data.user);
    }
  };

  const signUpWithEmail = async (email: string) => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: 'glucify://auth/verify-email',
      },
    });
    if (error) throw error;
  };

  const signInWithGoogle = useCallback(async () => {
    try {
      await promptAsync();
      
    } catch (error) {
      console.error('💥 OAuth initiation failed:', error);
    }
  }, [promptAsync]);

  const signUpWithGoogle = useCallback(async () => {
    try {
      await promptAsync();
      
    } catch (error) {
      console.error('💥 OAuth initiation failed:', error);
    }
  }, [promptAsync]);

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  const updateUser = async (data: { [key: string]: any }) => {
    if (!user) {
      throw new Error('No user logged in');
    }

    try {
      // Update the primary auth user with display_name
      const { error: authError } = await supabase.auth.updateUser({
        data: {
          display_name: data.data?.display_name || data.display_name,
        }
      });

      if (authError) {
        console.error('Error updating auth user:', authError);
        throw authError;
      }

      // If we have diabetes type, update or insert into user_diabetes_profiles table
      if (data.data?.type || data.type) {
        const diabetesType = data.data?.type || data.type;
        
        // Check if profile already exists
        const { data: existingProfile } = await supabase
          .from('user_diabetes_profiles')
          .select('*')
          .eq('user_id', user.id)
          .single();

        if (existingProfile) {
          // Update existing profile
          const { error: updateError } = await supabase
            .from('user_diabetes_profiles')
            .update({
              diabetes_type: diabetesType,
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', user.id);

          if (updateError) {
            console.error('Error updating diabetes profile:', updateError);
            throw updateError;
          }
        } else {
          // Insert new profile
          const { error: insertError } = await supabase
            .from('user_diabetes_profiles')
            .insert({
              user_id: user.id,
              diabetes_type: diabetesType,
              diagnosis_date: new Date().toISOString(),
              insulin_to_carb_ratio: 15,
              correction_factor: 50,
              target_glucose_min: 80,
              target_glucose_max: 180,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            });

          if (insertError) {
            console.error('Error inserting diabetes profile:', insertError);
            throw insertError;
          }
        }
      }

      console.log('✅ User profile updated successfully:', {
        display_name: data.data?.display_name || data.display_name,
        type: data.data?.type || data.type,
        user_id: user.id
      });
    } catch (error) {
      console.error('Error updating user profile:', error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        loading,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        signUpWithGoogle,
        signOut,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}