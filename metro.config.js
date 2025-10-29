const { getDefaultConfig } = require('expo/metro-config');

// Import polyfills early
require('./polyfills/structuredClone');

const config = getDefaultConfig(__dirname);

// Configure image handling to prevent jimp errors
config.resolver.assetExts.push(
  // Add any additional asset extensions you need
  'png', 'jpg', 'jpeg', 'gif', 'webp'
);

// Configure transformer to handle images more safely
config.transformer.minifierConfig = {
  ...config.transformer.minifierConfig,
  mangle: {
    ...config.transformer.minifierConfig?.mangle,
    keep_fnames: true, // Preserve function names to avoid jimp issues
  },
};

// Add resolver configuration to handle image processing
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

// Configure asset handling
config.transformer.assetPlugins = config.transformer.assetPlugins || [];

// Add resolver aliases to prevent jimp issues in web
config.resolver.alias = {
  ...config.resolver.alias,
  // Use web-specific image processor instead of jimp
  'jimp-compact': require.resolve('./utils/webImageProcessing.ts'),
};

// Configure web-specific settings
if (process.env.EXPO_PUBLIC_PLATFORM === 'web' || process.env.NODE_ENV === 'development') {
  // Disable problematic image processing in web
  config.transformer.assetPlugins = config.transformer.assetPlugins.filter(
    plugin => !plugin.includes('jimp')
  );
  
  // Add additional web-specific configurations
  config.resolver.platforms = ['web'];
}

module.exports = config; 