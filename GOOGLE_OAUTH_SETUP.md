# Google OAuth Setup for App Store Distribution

This guide will help you fix Google OAuth authentication for App Store distribution.

## 🚨 Common Issues with Production Builds

1. **Bundle Identifier Mismatch** - Development vs Production bundle IDs
2. **OAuth Redirect URLs** - Not configured for production
3. **Google OAuth Settings** - Missing production redirect URIs
4. **Environment Variables** - Not set for production

## 🔧 Step-by-Step Fix

### 1. Update Your Environment Variables

Create or update your `.env` file:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
EXPO_PUBLIC_APP_ENV=production
```

### 2. Configure Supabase OAuth Settings

1. Go to your **Supabase Dashboard**
2. Navigate to **Authentication > URL Configuration**
3. Add these **Redirect URLs**:
   ```
   glucify://auth/callback
   https://auth.expo.io/@your-expo-username/glucify
   https://your-project.supabase.co/auth/v1/callback
   ```

### 3. Configure Google OAuth

1. Go to **Google Cloud Console**
2. Navigate to **APIs & Services > Credentials**
3. Find your **OAuth 2.0 Client ID** for your app
4. Add these **Authorized redirect URIs**:
   ```
   https://your-project.supabase.co/auth/v1/callback
   glucify://auth/callback
   ```

### 4. Update App Configuration

The app configuration has been updated to use the correct bundle identifiers:

- **Development**: `com.tiggon.glucify.dev`
- **Production**: `com.tiggon.glucify`

### 5. Build for Production

```bash
# Install EAS CLI if not already installed
npm install -g @expo/eas-cli

# Login to Expo
eas login

# Build for production
eas build --platform ios --profile production
eas build --platform android --profile production
```

## 🧪 Testing Checklist

### Before App Store Submission

- [ ] Test Google OAuth in development build
- [ ] Test Google OAuth in preview build  
- [ ] Test Google OAuth in production build
- [ ] Verify redirect URLs work correctly
- [ ] Test both sign-in and sign-up flows
- [ ] Test error handling (network issues, etc.)

### Debug Steps

1. **Check Console Logs**
   ```javascript
   // The updated AuthContext now includes detailed logging
   console.log('🔗 OAuth redirect URL:', redirectTo);
   console.log('📱 Platform:', Platform.OS);
   console.log('🏗️ App ownership:', Constants.appOwnership);
   ```

2. **Verify Environment Variables**
   ```bash
   # Run the setup script
   node scripts/setup-production-auth.js
   ```

3. **Test OAuth Flow**
   - Try signing in with Google
   - Check if redirect works properly
   - Verify user session is created

## 🔍 Troubleshooting

### Issue: "OAuth error: redirect_uri_mismatch"

**Solution**: 
1. Check Google OAuth redirect URIs in Google Cloud Console
2. Ensure the redirect URL matches exactly
3. Add both development and production URLs

### Issue: "Invalid redirect URL"

**Solution**:
1. Check Supabase OAuth settings
2. Verify the redirect URLs are added correctly
3. Ensure the URL scheme matches your app configuration

### Issue: OAuth works in development but not production

**Solution**:
1. Verify bundle identifier is correct for production
2. Check that production environment variables are set
3. Ensure Google OAuth has production redirect URIs

## 📱 App Store Specific Requirements

### iOS
- Bundle ID: `com.tiggon.glucify`
- URL Scheme: `glucify`
- Associated Domains: `applinks:glucify.app`

### Android
- Package Name: `com.tiggon.glucify`
- Intent Filters: Configured for `glucify://` scheme

## 🚀 Production Deployment

1. **Build the app**:
   ```bash
   eas build --platform ios --profile production
   ```

2. **Test the build**:
   - Download the build
   - Install on a device
   - Test Google OAuth flow

3. **Submit to App Store**:
   ```bash
   eas submit --platform ios
   ```

## 📚 Additional Resources

- [Supabase OAuth Documentation](https://supabase.com/docs/guides/auth/social-login/auth-google)
- [Expo Authentication Guide](https://docs.expo.dev/guides/authentication/)
- [Google OAuth Setup](https://developers.google.com/identity/protocols/oauth2)
- [App Store Guidelines](https://developer.apple.com/app-store/review/guidelines/)

## 🆘 Getting Help

If you're still having issues:

1. Check the console logs for detailed error messages
2. Verify all configuration steps above
3. Test with a fresh build
4. Contact Supabase support if OAuth issues persist

---

**Note**: This setup ensures Google OAuth works correctly for both development and production builds, with proper error handling and logging for debugging. 