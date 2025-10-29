import { Platform } from 'react-native';

/**
 * Safely validate image URI
 */
export const validateImageUri = (uri: string | null | undefined): boolean => {
  if (!uri) return false;
  
  // Check if it's a valid URI format
  try {
    new URL(uri);
    return true;
  } catch {
    // For local file URIs, check if it starts with file:// or content://
    return uri.startsWith('file://') || uri.startsWith('content://') || uri.startsWith('data:');
  }
};

/**
 * Get safe image source for React Native Image component
 */
export const getSafeImageSource = (uri: string | null | undefined) => {
  if (!validateImageUri(uri)) {
    return null;
  }
  
  return { uri: uri! };
};

/**
 * Platform-specific image processing
 */
export const processImage = async (uri: string): Promise<string | null> => {
  if (!validateImageUri(uri)) {
    console.warn('Invalid image URI provided for processing');
    return null;
  }
  
  try {
    // For now, return the original URI
    // In a real implementation, you might want to resize, compress, or analyze the image
    return uri;
  } catch (error) {
    console.error('Error processing image:', error);
    return null;
  }
};

/**
 * Check if image processing is supported on current platform
 */
export const isImageProcessingSupported = (): boolean => {
  // Image processing might not work well in web environment
  return Platform.OS !== 'web';
}; 