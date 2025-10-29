import { supabase } from './supabase';

export interface DiabetesProfile {
  id: string;
  user_id: string;
  first_name?: string;
  last_name?: string;
  diabetes_type: 'type1' | 'type2';
  diagnosis_date: string;
  insulin_to_carb_ratio: string;
  correction_factor: string;
  target_glucose_min: string;
  target_glucose_max: string;
  timezone: string;
  created_at: string;
  updated_at: string;
  dexcom_connect?: boolean;
}

export class DiabetesProfileService {
  static async getUserProfile() {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user?.id) {
      throw new Error('User not authenticated');
    }

    const { data: profile, error } = await supabase
      .from('user_diabetes_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error) {
      throw new Error(`Error fetching profile: ${error.message}`);
    }

    return profile;
  }

  static async updateProfile(updates: Partial<DiabetesProfile>) {
    const { data, error } = await supabase
      .from('user_diabetes_profiles')
      .update(updates)
      .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
      .select()
      .single();

    if (error) {
      throw new Error(`Error updating profile: ${error.message}`);
    }

    return data;
  }

  static async createProfile(profile: Omit<DiabetesProfile, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('user_diabetes_profiles')
      .insert([{ ...profile, user_id: (await supabase.auth.getUser()).data.user?.id }])
      .select()
      .single();

    if (error) {
      throw new Error(`Error creating profile: ${error.message}`);
    }

    return data;
  }
}

// Call this after successful Dexcom connection
async function saveDexcomConnection(user_id: string, accessToken: string) {
  const { error } = await supabase
    .from('user_diabetes_profiles')
    .update({
      dexcom_connect: true,
      dexcom_accesstoken: accessToken,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', user_id);

  if (error) {
    console.error('Failed to save Dexcom connection:', error);
  }
}

async function loadDexcomStatus(user_id: string) {
  const { data, error } = await supabase
    .from('user_diabetes_profiles')
    .select('dexcom_connect, dexcom_accesstoken')
    .eq('user_id', user_id)
    .single();

  if (error) {
    console.error('Failed to load Dexcom status:', error);
    return { connected: false, accessToken: null };
  }
  return {
    connected: !!data?.dexcom_connect,
    accessToken: data?.dexcom_accesstoken || null,
  };
}

async function disconnectDexcom(user_id: string) {
  const { error } = await supabase
    .from('user_diabetes_profiles')
    .update({
      dexcom_connect: false,
      dexcom_accesstoken: null,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', user_id);

  if (error) {
    console.error('Failed to disconnect Dexcom:', error);
  }
}
