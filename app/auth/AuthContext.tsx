import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from '../../services/supabase';

import { TrialService } from '../../services/TrialService';
import * as Google from 'expo-auth-session/providers/google'

type AuthContextType = {
  session: Session | null;
  user: SupabaseUser | null;
  loading: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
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
      
      // Only check if user has a trial, don't create one
      const trialStatus = await TrialService.getTrialStatus();
      
      if (trialStatus) {
        console.log('✅ User has an active trial:', trialStatus);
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
          // Check if this is a new user (first time signing in)
          const isNewUser = session.user.created_at === session.user.last_sign_in_at;
          
          if (isNewUser) {
            console.log('🆕 New user signed up with OAuth');
            // For new users, we'll handle onboarding in the TrialGuard
            // The user will be redirected to onboarding flow
          } else {
            console.log('👤 Existing user signed in');
            // For existing users, check trial status
            await handleTrialForUser(session.user);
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
      console.log("🔐 Google OAuth initiated (Sign In)");
      
    } catch (error) {
      console.error('💥 OAuth initiation failed:', error);
    }
  }, [promptAsync]);

 

  // const signInWithGoogle = async () => {
  //   let redirectTo = '';
  //   let expoUsername = 'puddingbear'; // Default to your actual username
    
  //   // Determine the correct redirect URL based on platform and environment
  //   if (Platform.OS === 'web') {
  //     // For web, use your Supabase callback
  //     redirectTo = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/auth/v1/callback`;
  //   } else if (Constants.appOwnership === 'expo') {
  //     // For Expo Go, use the Expo Auth Proxy
  //     // Try multiple methods to get the username
      
  //     // Method 1: Try to get from Constants
  //     if (Constants.expoConfig?.owner) {
  //       expoUsername = Constants.expoConfig.owner;
  //     }
  //     // Method 2: Try to get from app.json/app.config.js
  //     else if (Constants.expoConfig?.extra?.expoUsername) {
  //       expoUsername = Constants.expoConfig.extra.expoUsername;
  //     }
  //     // Method 3: Use environment variable
  //     else if (process.env.EXPO_PUBLIC_EXPO_USERNAME) {
  //       expoUsername = process.env.EXPO_PUBLIC_EXPO_USERNAME;
  //     }
      
  //     redirectTo = `https://auth.expo.io/@${expoUsername}/glucify`;
  //   } else {
  //     // For standalone/bare apps (production builds), use your custom scheme
  //     // This is the most important one for App Store builds
  //     redirectTo = 'glucify://auth/callback';
  //   }

  //   console.log('🔗 OAuth redirect URL (Sign Up):', redirectTo);
  //   console.log('📱 Platform:', Platform.OS);
  //   console.log('🏗️ App ownership:', Constants.appOwnership);
  //   console.log('👤 Expo username:', expoUsername);

  //   try {
  //     // Fix: Use the correct method 'signInWithOAuth' instead of 'signUpWithOAuth'
  //     const { data, error } = await supabase.auth.signInWithOAuth({
  //       provider: 'google',
  //       options: {
  //         redirectTo,
  //         queryParams: {
  //           access_type: 'offline',
  //           prompt: 'consent',
  //         },
  //       },
  //     });
      
  //     console.log("🔐 Google OAuth initiated (Sign Up)");
  //     console.log("📊 OAuth data:", data);
  //     console.log("❌ OAuth error:", error);
      
  //     if (error) {
  //       console.error('🚨 Google OAuth error:', error);
        
  //       // Provide specific error messages for common issues
  //       if (error.message.includes('redirect_uri_mismatch')) {
  //         console.error('💡 Fix: Check Google OAuth redirect URIs in Google Cloud Console');
  //         console.error('   Add this URL:', redirectTo);
  //       } else if (error.message.includes('invalid_client')) {
  //         console.error('💡 Fix: Check Google OAuth credentials in Supabase Dashboard');
  //       } else if (error.message.includes('redirect_uri')) {
  //         console.error('💡 Fix: Add redirect URL to Supabase OAuth settings:', redirectTo);
  //       }
        
  //       throw error;
  //     }
      
  //     // If we get here, OAuth was initiated successfully
  //     console.log('✅ OAuth flow initiated successfully (Sign Up)');
      
  //     // For simulator, we need to handle the redirect manually
  //     if (Platform.OS === 'ios' && Constants.appOwnership === 'expo') {
  //       console.log('📱 Simulator detected - OAuth may need manual handling');
  //       console.log('💡 Try opening the OAuth URL in a browser if the flow doesn\'t complete');
  //     }
      
  //   } catch (error) {
  //     console.error('💥 OAuth initiation failed:', error);
  //     throw error;
  //   }
    
  //   // Note: For OAuth sign-up, the user will be created and onboarding will be handled
  //   // in the auth state change listener after the OAuth redirect
  // };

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