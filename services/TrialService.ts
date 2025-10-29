import { apiClient } from './apiClient';
import { supabase } from './supabase';
import { TrialStatus } from '../types/payment';

const API_BASE_URL = (() => {
  const url = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:3001';
  // Remove trailing slash and ensure proper formatting
  const cleanUrl = url.replace(/\/+$/, '');
  return `${cleanUrl}/api`;
})();

export class TrialService {
  // Get authentication headers (same as PaymentService)
  private static async getAuthHeaders() {
    try {
      // First, ensure we have a valid session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        if (__DEV__) {
          console.error('❌ Session error:', sessionError);
        }
        throw new Error('Session error - please sign in again');
      }
      
      const token = session?.access_token;
      
      if (!session) {
        if (__DEV__) {
          console.warn('❌ No session found, user may not be authenticated');
        }
        throw new Error('No session found - please sign in');
      }
      
      if (!token) {
        if (__DEV__) {
          console.warn('❌ No access token found in session');
        }
        throw new Error('No access token - please sign in again');
      }
      
      if (session.expires_at && Date.now() > session.expires_at * 1000) {
        if (__DEV__) {
          console.warn('❌ Session has expired, attempting to refresh...');
        }
        
        // Try to refresh the session
        const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
        
        if (refreshError || !refreshData.session) {
          if (__DEV__) {
            console.error('❌ Failed to refresh session:', refreshError);
          }
          throw new Error('Session expired - please sign in again');
        }
        
        if (__DEV__) {
          console.log('✅ Session refreshed successfully');
        }
        
        // Use the refreshed session
        const refreshedToken = refreshData.session.access_token;
        return {
          'Authorization': `Bearer ${refreshedToken}`,
          'Content-Type': 'application/json',
        };
      }
      
      return {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      };
    } catch (error) {
      if (__DEV__) {
        console.error('❌ Error getting auth headers:', error);
      }
      throw new Error('Authentication failed - please sign in');
    }
  }

  // Get trial status for current user
  static async getTrialStatus(): Promise<TrialStatus | null> {
    try {
      const headers = await this.getAuthHeaders();
      
      const response = await apiClient.get(`/api/trial/status`, { headers });

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to get trial status');
      }

      return response.data.data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        // No trial found for user
        if (__DEV__) {
          console.log('📝 No trial found for user - they may be new');
        }
        return null;
      }
      
      if (__DEV__) {
        console.error('Error getting trial status:', {
          status: error?.response?.status,
          statusText: error?.response?.statusText,
          data: error?.response?.data,
          message: error?.message
        });
      }
      
      // Return null to indicate no trial found
      return null;
    }
  }

  // Create trial for current user
  static async createTrial(): Promise<void> {
    try {
      const headers = await this.getAuthHeaders();
      
      const response = await apiClient.post(`/api/trial/create`, {}, { headers });

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to create trial');
      }

      if (__DEV__) {
        console.log('✅ Trial created successfully');
      }
    } catch (error: any) {
      if (__DEV__) {
        console.error('Error creating trial:', {
          status: error?.response?.status,
          statusText: error?.response?.statusText,
          data: error?.response?.data,
          message: error?.message
        });
      }
      throw error;
    }
  }

  // End trial for current user
  static async endTrial(): Promise<void> {
    try {
      const headers = await this.getAuthHeaders();
      
      const response = await apiClient.post(`/api/trial/end`, {}, { headers });

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to end trial');
      }

      if (__DEV__) {
        console.log('✅ Trial ended successfully');
      }
    } catch (error: any) {
      if (__DEV__) {
        console.error('Error ending trial:', {
          status: error?.response?.status,
          statusText: error?.response?.statusText,
          data: error?.response?.data,
          message: error?.message
        });
      }
      throw error;
    }
  }

  // Get beta user count
  static async getBetaUserCount(): Promise<{ betaUserCount: number; maxBetaUsers: number }> {
    try {
      const response = await apiClient.get(`/api/trial/beta-count`);

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to get beta user count');
      }

      return response.data.data;
    } catch (error: any) {
      if (__DEV__) {
        console.error('Error getting beta user count:', {
          status: error?.response?.status,
          statusText: error?.response?.statusText,
          data: error?.response?.data,
          message: error?.message
        });
      }
      return { betaUserCount: 0, maxBetaUsers: 100 };
    }
  }

  // Check if user can get beta pricing
  static async canGetBetaPricing(): Promise<{
    canGetBetaPricing: boolean;
    betaUserCount: number;
    maxBetaUsers: number;
  }> {
    try {
      const headers = await this.getAuthHeaders();
      
      const response = await apiClient.get(`/api/trial/beta-eligibility`, { headers });

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to check beta pricing eligibility');
      }

      return response.data.data;
    } catch (error: any) {
      if (__DEV__) {
        console.error('Error checking beta pricing eligibility:', {
          status: error?.response?.status,
          statusText: error?.response?.statusText,
          data: error?.response?.data,
          message: error?.message
        });
      }
      return { canGetBetaPricing: false, betaUserCount: 0, maxBetaUsers: 100 };
    }
  }

  // Create user trial record in user_trials table
  static async createUserTrial(userId: string, email: string, displayName: string): Promise<void> {
    try {
      const headers = await this.getAuthHeaders();
      
      const trialData = {
        user_id: userId,
        email: email,
        display_name: displayName,
        trial_start_date: new Date().toISOString(),
        trial_end_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), // 14 days from now
        is_active: true,
        is_beta_user: false,
        beta_user_number: null,
      };
      
      const response = await apiClient.post(`/api/trial/create`, trialData, { headers });

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to create trial');
      }

      if (__DEV__) {
        console.log('✅ User trial created successfully:', {
          userId,
          email,
          displayName,
          trialStartDate: trialData.trial_start_date,
          trialEndDate: trialData.trial_end_date,
          isActive: trialData.is_active
        });
      }
    } catch (error: any) {
      if (__DEV__) {
        console.error('Error creating user trial:', {
          status: error?.response?.status,
          statusText: error?.response?.statusText,
          data: error?.response?.data,
          message: error?.message
        });
      }
      throw error;
    }
  }

  // Debug configuration
  static debugConfig(): void {
    console.log('🔧 TrialService Configuration Debug:', {
      apiBaseUrl: API_BASE_URL,
      hasBackendUrl: !!process.env.EXPO_PUBLIC_BACKEND_URL,
      backendUrl: process.env.EXPO_PUBLIC_BACKEND_URL,
      environment: process.env.NODE_ENV,
      isDev: __DEV__
    });
  }

  // Health check
  static async healthCheck(): Promise<boolean> {
    try {
      const response = await apiClient.get(`/health`, { timeout: 5000 });

      return response.status >= 200 && response.status < 300;
    } catch (error: any) {
      if (__DEV__) {
        console.error('TrialService health check failed:', {
          status: error?.response?.status,
          statusText: error?.response?.statusText,
          message: error?.message
        });
      }
      return false;
    }
  }
} 