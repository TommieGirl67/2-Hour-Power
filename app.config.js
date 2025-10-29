// Load environment variables from .env file
require('dotenv').config();

// Read environment variables from .env file if available
const getEnvVar = (name) => {
  return process.env[name];
};

// Determine environment
const APP_ENV = process.env.EXPO_PUBLIC_APP_ENV || process.env.NODE_ENV || 'development';
const isProduction = APP_ENV === 'production';
const isPreview = APP_ENV === 'preview';

export default {
  expo: {
    name: isProduction ? "Glucify" : `Glucify ${APP_ENV}`,
    slug: "glucify",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/noBgWhite.png",
    scheme: "glucify",
    userInterfaceStyle: "automatic",
    owner: "glucify",
    splash: {
      image: "./assets/images/noBgWhite.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    assetBundlePatterns: [
      "**/*"
    ],
    extra: {
      expoUsername: process.env.EXPO_PUBLIC_EXPO_USERNAME || "puddingbear",
      // Expose Dexcom credentials to the app at build time (values come from .env)
      dexcomClientId: getEnvVar('EXPO_PUBLIC_DEXCOM_CLIENT_ID'),
      dexcomClientSecret: getEnvVar('EXPO_PUBLIC_DEXCOM_CLIENT_SECRET'),
      eas: {
        projectId: "298c07c9-f396-4c7a-8dd2-cb6ced30da78"
      }
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.glucify.app",
      buildNumber: "1",
      infoPlist: {
        CFBundleURLTypes: [
          {
            CFBundleURLName: "glucify-oauth",
            CFBundleURLSchemes: ["glucify"]
          }
        ],
        NSCameraUsageDescription: "Allow Glucify to access your camera to scan food for carb counting.",
        NSHealthShareUsageDescription: "Allow Glucify to read your health data to provide better diabetes management insights.",
        NSHealthUpdateUsageDescription: "Allow Glucify to write health data to track your glucose readings and meals.",
        LSApplicationQueriesSchemes: ["dexcom"],
        ITSAppUsesNonExemptEncryption: false
      },
      associatedDomains: ["applinks:glucify.app"],
      usesAppleSignIn: false
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/images/noBgWhite.png",
        backgroundColor: "#ffffff"
      },
      package: "com.glucify.app",
      versionCode: 1,
      permissions: [
        "CAMERA",
        "INTERNET",
        "ACCESS_NETWORK_STATE"
      ],
      intentFilters: [
        {
          action: "VIEW",
          autoVerify: true,
          data: [
            {
              scheme: "glucify"
            }
          ],
          category: ["BROWSABLE", "DEFAULT"]
        },
        {
          action: "VIEW",
          data: [
            {
              scheme: "glucify",
              host: "dexcom-auth"
            }
          ],
          category: ["BROWSABLE", "DEFAULT"]
        }
      ]
    },
    web: {
      bundler: "metro",
      output: "static",
      favicon: "./assets/images/noBgWhite.png"
    },
    plugins: [
      "expo-router",
      [
        "expo-camera",
        {
          cameraPermission: "Allow Glucify to access your camera to scan food for carb counting."
        }
      ]
    ],
    experiments: {
      typedRoutes: true
    }
  }
}; 