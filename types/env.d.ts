declare global {
  namespace NodeJS {
    interface ProcessEnv {
      EXPO_PUBLIC_OPENAI_API_KEY: string;
      EXPO_PUBLIC_DEXCOM_CLIENT_ID: string;
      EXPO_PUBLIC_DEXCOM_CLIENT_SECRET: string;
    }
  }
}

// Ensure this file is treated as a module
export {};