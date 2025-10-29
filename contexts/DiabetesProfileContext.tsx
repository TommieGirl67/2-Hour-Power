import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { DiabetesProfileService, DiabetesProfile } from '../services/DiabetesProfileService';
import { useAuth } from './AuthContext';

type DiabetesProfileContextType = {
  profile: DiabetesProfile | null;
  isLoading: boolean;
  updateProfile: (updatedProfile: Partial<DiabetesProfile>) => Promise<void>;
  refreshProfile: () => Promise<void>;
  createProfile: (profile: Omit<DiabetesProfile, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
};

const DiabetesProfileContext = createContext<DiabetesProfileContextType | undefined>(undefined);

export function DiabetesProfileProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<DiabetesProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const hasLoadedRef = useRef(false);

  const loadProfile = async () => {
    if (!user?.id || hasLoadedRef.current) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const data = await DiabetesProfileService.getUserProfile();
      if (data) {
        setProfile(data);
      } else {
        setProfile(null);
      }
      hasLoadedRef.current = true;
    } catch (error) {
      // console.error('Error loading diabetes profile:', error);
      // This is not an error condition, just set profile to null
      if (error instanceof Error && error.message.includes('No rows found')) {
        setProfile(null);
      } else {
        // For other errors, still set to null but log the error
        setProfile(null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id && !hasLoadedRef.current) {
      loadProfile();
    } else if (!user?.id) {
      // Reset when user logs out
      setProfile(null);
      hasLoadedRef.current = false;
      setIsLoading(false);
    }
  }, [user?.id]);

  const updateProfile = async (updatedProfile: Partial<DiabetesProfile>) => {
    if (!user?.id || !profile) return;
    console.log("updatedProfile" , updatedProfile);
    try {
      const updatedData = await DiabetesProfileService.updateProfile(updatedProfile);
      setProfile(updatedData);
    } catch (error) {
      console.error('Error updating diabetes profile:', error);
      throw error;
    }
  };

  const refreshProfile = async () => {
    hasLoadedRef.current = false;
    await loadProfile();
  };

  const createProfile = async (profile: Omit<DiabetesProfile, 'id' | 'created_at' | 'updated_at'>) => {
    if (!user?.id) return;
    try {
      const newProfile = await DiabetesProfileService.createProfile(profile);
      setProfile(newProfile);
    } catch (error) {
      console.error('Error creating diabetes profile:', error);
      throw error;
    }
  };

  return (
    <DiabetesProfileContext.Provider
      value={{
        profile,
        isLoading,
        updateProfile,
        refreshProfile,
        createProfile,
      }}
    >
      {children}
    </DiabetesProfileContext.Provider>
  );
}

export function useDiabetesProfile() {
  const context = useContext(DiabetesProfileContext);
  if (context === undefined) {
    throw new Error('useDiabetesProfile must be used within a DiabetesProfileProvider');
  }
  return context;
} 