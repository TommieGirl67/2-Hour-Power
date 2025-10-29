import axios from 'axios';
import * as AuthSession from 'expo-auth-session';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export interface DexcomConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  appSchemeRedirectUri: string;
  baseUrl: string;
}

export interface DexcomGlucoseReading {
  value: number;
  trend: string;
  time: string;
  displayTime: string;
}

export interface DexcomAuthResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

export class DexcomService {
  private static config: DexcomConfig;
  private static preferredRegion: 'US' | 'EU' = 'US';

  static setRegion(region: 'US' | 'EU') {
    this.preferredRegion = region;
    // Force re-compute config so baseUrl updates
    this.config = undefined as unknown as DexcomConfig;
  }

  static getConfig(): DexcomConfig {
    if (!this.config) {
      // Try multiple sources for environment variables
      let clientId = '';
      let clientSecret = '';

      try {
        // Method 1: Direct process.env access (for development)
        if (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_DEXCOM_CLIENT_ID) {
          clientId = process.env.EXPO_PUBLIC_DEXCOM_CLIENT_ID;
        }
        if (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_DEXCOM_CLIENT_SECRET) {
          clientSecret = process.env.EXPO_PUBLIC_DEXCOM_CLIENT_SECRET;
        }

        // Method 3: Direct process.env access (for development)
        if (!clientId && typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_DEXCOM_CLIENT_ID) {
          clientId = process.env.EXPO_PUBLIC_DEXCOM_CLIENT_ID;
        }
        if (!clientSecret && typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_DEXCOM_CLIENT_SECRET) {
          clientSecret = process.env.EXPO_PUBLIC_DEXCOM_CLIENT_SECRET;
        }

        // Method 4: Constants.expoConfig.extra (for production builds)
        if (!clientId && Constants.expoConfig?.extra?.dexcomClientId) {
          clientId = Constants.expoConfig.extra.dexcomClientId;
        }
        if (!clientSecret && Constants.expoConfig?.extra?.dexcomClientSecret) {
          clientSecret = Constants.expoConfig.extra.dexcomClientSecret;
        }

        // Method 5: Check if environment variables are missing
        if (!clientId) {
          throw new Error('Missing required environment variable: EXPO_PUBLIC_DEXCOM_CLIENT_ID');
        }
        // clientSecret is optional for PKCE public clients; don't force it
      } catch (error) {
        console.error('Error loading Dexcom configuration:', error);
        throw new Error('Failed to load Dexcom configuration. Please check your environment variables.');
      }

      // Create two redirect URIs; native uses app scheme, web uses path
      // Use dedicated dexcom-auth route so the auth session can auto-close quickly
      const appSchemeRedirectUri = AuthSession.makeRedirectUri({ scheme: 'glucify', path: 'dexcom-auth' });
      let redirectUri = AuthSession.makeRedirectUri({ path: 'dexcom-auth' });

      // Allow explicit override for cases like http://localhost:8081/dexcom-auth
      // const redirectOverride = (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_DEXCOM_REDIRECT_URI)
      //   || (Constants.expoConfig?.extra as any)?.dexcomRedirectUri;
      // if (redirectOverride) {
      //   redirectUri = redirectOverride as string;
      // }
      let url = process.env.EXPO_PUBLIC_DEXCOM_ENV === 'development' ? 'https://sandbox-api.dexcom.com' 
      : DexcomService.preferredRegion === 'US' ? 'https://api.dexcom.com' : 'https://sandbox-api.dexcom.com'

      this.config = {
        clientId,
        clientSecret,
        redirectUri,
        appSchemeRedirectUri,
        // Use Dexcom sandbox for testing
        baseUrl: url
      };

      console.log('DexcomService Config:', {
        clientId: clientId ? `${clientId.substring(0, 8)}...` : 'MISSING',
        clientSecret: clientSecret ? `${clientSecret.substring(0, 8)}...` : 'MISSING',
        redirectUri: this.config.redirectUri,
        appSchemeRedirectUri,
        baseUrl: this.config.baseUrl,
        region: DexcomService.preferredRegion,
        isDev: __DEV__,
        hasConstants: !!Constants.expoConfig?.extra,
        processEnvKeys: typeof process !== 'undefined' ? Object.keys(process.env || {}).filter(key => key.includes('DEXCOM')) : [],
        constantsExtra: Constants.expoConfig?.extra ? Object.keys(Constants.expoConfig.extra) : []
      });
    }

    return this.config;
  }

  static createAuthRequest(region?: 'US' | 'EU') {
    if (region) {
      // Ensure endpoints align with selected region at hook creation time
      DexcomService.setRegion(region);
    }
    const config = this.getConfig();
    const redirectUriToUse = config.redirectUri;
    const isSandbox = (config.baseUrl || '').includes('sandbox');
    
    // Generate a random state to match Dexcom example and improve CSRF safety
    const randomState = Math.random().toString(36).slice(2) + Date.now().toString(36);

    return AuthSession.useAuthRequest(
      {
        clientId: config.clientId,
        clientSecret: config.clientSecret,
        redirectUri: redirectUriToUse,
        responseType: AuthSession.ResponseType.Code,
        scopes: ['offline_access']
        // scopes: ['openid', 'offline_access', 'egv', 'calibration', 'device', 'statistics', 'event'],
        // usePKCE: true,
        // extraParams: { prompt: 'consent', state: randomState },
      },
      {
        authorizationEndpoint: `${config.baseUrl}/v2/oauth2/login`,
        tokenEndpoint: `${config.baseUrl}/v2/oauth2/token`,
      }
    );
  }

  static async exchangeCodeForToken(code: string, codeVerifier?: string): Promise<DexcomAuthResponse> {
    const config = this.getConfig();

    console.log('codeVerifier', codeVerifier);
    console.log('code', code);

    console.log('🔄 Starting token exchange:', {
      platform: Platform.OS,
      hasCode: !!code,
      codeLength: code?.length,
      redirectUri: config.redirectUri,
      baseUrl: config.baseUrl
    });

    // For now, try direct API call for all platforms
    // TODO: Implement backend proxy for production web deployment
    try {
      console.log('📱 Using direct API call for token exchange');

      const redirectUriToUse = config.redirectUri;
      const isSandbox = (config.baseUrl || '').includes('sandbox');
      const tokenRequestData: Record<string, string> = {
        client_id: config.clientId,
        code: code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUriToUse,
      };

      console.log('tokenRequestData', tokenRequestData);

      if (isSandbox) {
        // Sandbox: prefer confidential client flow using client_secret
        if (config.clientSecret) {
          tokenRequestData.client_secret = config.clientSecret;
        }
      } else {
        // Production/EU: prefer PKCE when available; fallback to client_secret if provided
        if (codeVerifier) {
          tokenRequestData.code_verifier = codeVerifier;
        } else if (config.clientSecret) {
          tokenRequestData.client_secret = config.clientSecret;
        }
      }

      console.log('📤 Token request details:', {
        url: `${config.baseUrl}/v2/oauth2/token`,
        client_id: tokenRequestData.client_id?.substring(0, 8) + '...',
        redirect_uri: tokenRequestData.redirect_uri,
        grant_type: tokenRequestData.grant_type,
        hasCode: !!tokenRequestData.code,
        hasClientSecret: !!(tokenRequestData as any).client_secret,
        hasCodeVerifier: !!tokenRequestData.code_verifier,
        platform: Platform.OS
      });

      const response = await axios.post(
        `${config.baseUrl}/v2/oauth2/token`,
        new URLSearchParams(tokenRequestData),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            // 'User-Agent': 'Glucify-App/1.0'
          },
          timeout: 30000, // 30 second timeout
          validateStatus: (status) => status < 500 // Don't throw on 4xx errors
        }
      );

      console.log('✅ Token exchange response:', {
        status: response.status,
        hasAccessToken: !!response.data?.access_token,
        hasRefreshToken: !!response.data?.refresh_token,
        expiresIn: response.data?.expires_in,
        tokenType: response.data?.token_type
      });

      if (response.status >= 400) {
        const description = response.data?.error_description || response.data?.error || 'Token exchange failed';
        if (response.status === 401) {
          throw new Error(`HTTP 401: ${description}. Verify EXPO_PUBLIC_DEXCOM_CLIENT_ID/SECRET and that the redirect URI '${redirectUriToUse}' is registered for your Dexcom client (region ${DexcomService.preferredRegion}).`);
        }
        throw new Error(`HTTP ${response.status}: ${description}`);
      }

      return response.data;

    } catch (error: any) {
      console.error('❌ Direct API call failed:', error);

      // If we're on web and got a CORS error, provide helpful message
      if (Platform.OS === 'web' && (error.code === 'ERR_NETWORK' || error.message?.includes('CORS'))) {
        throw new Error('CORS_ERROR: Web browser security prevents direct API access. Please use the mobile app for Dexcom integration.');
      }

      // Re-throw the original error with more context
      throw new Error(`Token exchange failed: ${error.message || 'Unknown error'}`);
    }
  }

  static async refreshToken(refreshToken: string): Promise<DexcomAuthResponse> {
    const config = this.getConfig();
    
    const response = await axios.post(
      `${config.baseUrl}/v2/oauth2/token`,
      new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
      { 
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 10000
      }
    );
    
    return response.data;
  }

  static async getGlucoseReadings(
    accessToken: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<DexcomGlucoseReading[]> {
    const config = this.getConfig();

    // Default to last 3 hours if no dates provided
    const now = endDate || new Date();
    const start = startDate || new Date(now.getTime() - 3 * 60 * 60 * 1000);

    // Use backend proxy for web platform to avoid CORS issues
    if (Platform.OS === 'web') {
      console.log('🌐 Using backend proxy for glucose readings (web platform)');

      const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
      if (!backendUrl) {
        throw new Error('Missing required environment variable: EXPO_PUBLIC_BACKEND_URL');
      }
      const response = await axios.get(`${backendUrl}/api/dexcom/glucose`, {
        params: {
          access_token: accessToken,
          start_date: this.formatDexcomDate(start),
          end_date: this.formatDexcomDate(now)
        },
        timeout: 30000
      });

      if (!response.data.success) {
        throw new Error(response.data.error || 'Backend proxy error');
      }

      return response.data.data || [];
    } else {
      // Direct API call for mobile platforms
      console.log('📱 Using direct API call for glucose readings (mobile platform)');

      const url = `${config.baseUrl}/v2/users/self/egvs?startDate=${this.formatDexcomDate(start)}&endDate=${this.formatDexcomDate(now)}`;

      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        timeout: 30000
      });

      return response.data.egvs || response.data || [];
    }
  }

  static async validateToken(accessToken: string): Promise<boolean> {
    try {
      await this.getGlucoseReadings(accessToken);
      return true;
    } catch (error) {
      console.log('Token validation failed:', error);
      return false;
    }
  }

  private static formatDexcomDate(date: Date): string {
    // Returns YYYY-MM-DDTHH:mm:ss
    return date.toISOString().slice(0, 19);
  }

  static getAuthorizationUrl(): string {
    const config = this.getConfig();
    const state = Math.random().toString(36).slice(2) + Date.now().toString(36);
    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: 'code',
      scope: 'openid offline_access egv calibration device statistics event',
      prompt: 'consent',
      state
    });
    
    return `${config.baseUrl}/v2/oauth2/login?${params.toString()}`;
  }
}
