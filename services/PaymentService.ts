import { apiClient } from './apiClient';
import { 
  SubscriptionPlan, 
  UserSubscription, 
  PaymentIntent, 
  CreateSubscriptionRequest,
  UpdateSubscriptionRequest,
  BetaStatus,
  SubscriptionPlansResponse,
  UserSubscriptionResponse
} from '../types/payment';
import { supabase } from './supabase';

const API_BASE_URL = (() => {
  const url = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:3001';
  // Remove trailing slash and ensure proper formatting
  const cleanUrl = url.replace(/\/+$/, '');
  return cleanUrl;
})();

export class PaymentService {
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

  // Health check to test backend connectivity
  static async healthCheck(): Promise<boolean> {
    try {
      const response = await apiClient.get(`/health`, { timeout: 5000 });
      
      return true;
    } catch (error: any) {
      console.error('❌ Backend health check failed:', error);
      return false;
    }
  }

  // Get available subscription plans
  static async getPlans(): Promise<SubscriptionPlansResponse> {
    try {
      const response = await apiClient.get(`/api/payment/plans`);
      return response.data;
    } catch (error) {
      console.error('Error fetching plans:', error);
      throw new Error('Failed to fetch subscription plans');
    }
  }

  // Get user's subscription
  static async getUserSubscription(): Promise<UserSubscriptionResponse> {
    try {
      const response = await apiClient.get(`/api/payment/subscription`);
      console.log('getUserSubscription response', response.data);
      return response.data.data;
    } catch (error) {
      console.error('Error fetching user subscription:', error);
      throw new Error('Failed to fetch user subscription');
    }
  }

  // Get beta user status
  static async getBetaStatus(): Promise<BetaStatus> {
    try {
      const response = await apiClient.get(`/api/payment/beta-status`);
      // console.log('response', response);
      return response.data.data;
    } catch (error) {
      console.error('Error fetching beta status:', error);
      throw new Error('Failed to fetch beta status');
    }
  }

  // Create subscription
  static async createSubscription(request: CreateSubscriptionRequest): Promise<UserSubscription> {
    try {
      
      console.log('createSubscription request', request);
      const response = await apiClient.post(`/api/payment/subscription`, request);

      
      return response.data.data;
    } catch (error: any) {
      if (__DEV__) {
        console.error('❌ Error creating subscription:', {
          status: error?.response?.status,
          statusText: error?.response?.statusText,
          data: error?.response?.data,
          message: error?.message
        });
      }
      throw new Error('Failed to create subscription');
    }
  }

  // Update subscription
  static async updateSubscription(request: UpdateSubscriptionRequest): Promise<UserSubscription> {
    try {
      const response = await apiClient.put(`/api/payment/subscription`, request);
      return response.data.data;
    } catch (error) {
      console.error('Error updating subscription:', error);
      throw new Error('Failed to update subscription');
    }
  }

  // Cancel subscription
  static async cancelSubscription(): Promise<void> {
    try {
      await apiClient.delete(`/api/payment/subscription`);
    } catch (error) {
      console.error('Error canceling subscription:', error);
      throw new Error('Failed to cancel subscription');
    }
  }

  // Create payment intent
  static async createPaymentIntent(amount: number, currency: string = 'usd'): Promise<PaymentIntent> {
    try {
      const response = await apiClient.post(`/api/payment/payment-intent`, { amount, currency });
      return response.data.data;
    } catch (error) {
      console.error('Error creating payment intent:', error);
      throw new Error('Failed to create payment intent');
    }
  }

  // Check if user has active subscription
  static async hasActiveSubscription(): Promise<boolean> {
    try {
      const subscription = await this.getUserSubscription();
      return subscription.subscription?.status === 'active' || subscription.subscription?.status === 'trial';
    } catch (error) {
      console.error('Error checking subscription status:', error);
      return false;
    }
  }

  // Check if user is in trial period
  static async isInTrialPeriod(): Promise<boolean> {
    try {
      const subscription = await this.getUserSubscription();
      if (!subscription.subscription) return false;
      
      const now = new Date();
      const trialEnd = subscription.subscription.trialEnd;
      
      return subscription.subscription.status === 'trial' && !!trialEnd && now < trialEnd;
    } catch (error) {
      console.error('Error checking trial status2:', error);
      return false;
    }
  }

  // Get trial days remaining
  static async getTrialDaysRemaining(): Promise<number> {
    try {
      const subscription = await this.getUserSubscription();
      if (!subscription.subscription?.trialEnd) return 0;
      
      const now = new Date();
      const trialEnd = subscription.subscription.trialEnd;
      const diffTime = trialEnd.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      return Math.max(0, diffDays);
    } catch (error) {
      console.error('Error calculating trial days:', error);
      return 0;
    }
  }
} 