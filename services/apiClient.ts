import axios from 'axios';
import { supabase } from './supabase';

let cachedToken: string = '';
let tokenExpiryMs: number = 0;

const BASE_URL = (() => {
  const url = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:3001';
  return url.replace(/\/+$/, '');
})();

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
});

apiClient.interceptors.request.use(async (config) => {
  const now = Date.now();
  if (!cachedToken || now >= tokenExpiryMs - 60000) {
    const { data: { session } } = await supabase.auth.getSession();
    cachedToken = session?.access_token || '';
    tokenExpiryMs = session?.expires_at ? session.expires_at * 1000 : now + 5 * 60 * 1000;
  }

  if (!config.headers) config.headers = {} as any;
  if (cachedToken) {
    (config.headers as any)['Authorization'] = `Bearer ${cachedToken}`;
  }
  (config.headers as any)['Content-Type'] = (config.headers as any)['Content-Type'] || 'application/json';
  (config.headers as any)['X-Client'] = 'glucify-app';
  (config.headers as any)['X-App-Platform'] = typeof navigator !== 'undefined' ? 'web' : 'native';
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    return Promise.reject(error);
  }
);

