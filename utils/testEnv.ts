export function testEnvironmentConfiguration() {

  // Test if URLs are valid
  const isValidUrl = (url: string) => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  console.log('=== End Environment Test ===');

  const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;

  return {
    EXPO_PUBLIC_BACKEND_URL: backendUrl,
    EXPO_PUBLIC_SUPABASE_URL: supabaseUrl,
    isBackendUrlValid: backendUrl ? isValidUrl(backendUrl) : false,
    isSupabaseUrlValid: supabaseUrl ? isValidUrl(supabaseUrl) : false
  };
}
