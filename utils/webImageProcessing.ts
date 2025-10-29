import { Platform } from 'react-native';

/**
 * Web-safe image processing that avoids Jimp completely
 */
export class WebImageProcessor {
  private static instance: WebImageProcessor;

  static getInstance(): WebImageProcessor {
    if (!WebImageProcessor.instance) {
      WebImageProcessor.instance = new WebImageProcessor();
    }
    return WebImageProcessor.instance;
  }

  /**
   * Process image safely for web environment
   */
  async processImage(uri: string): Promise<string | null> {
    if (!uri || typeof uri !== 'string') {
      console.warn('Invalid image URI provided');
      return null;
    }

    // For web, just return the original URI
    // No processing to avoid Jimp errors
    return uri;
  }

  /**
   * Validate image URI format
   */
  validateUri(uri: string): boolean {
    if (!uri || typeof uri !== 'string') {
      return false;
    }

    // Check for valid URI patterns
    const validPatterns = [
      /^file:\/\//,
      /^content:\/\//,
      /^data:image\//,
      /^https?:\/\//,
    ];

    return validPatterns.some(pattern => pattern.test(uri));
  }

  /**
   * Get image dimensions using browser APIs
   */
  async getImageDimensions(uri: string): Promise<{ width: number; height: number } | null> {
    if (!this.validateUri(uri)) {
      return null;
    }

    try {
      if (Platform.OS === 'web') {
        return new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            resolve({ width: img.width, height: img.height });
          };
          img.onerror = () => {
            console.warn('Failed to load image for dimension check');
            resolve({ width: 800, height: 600 }); // Default fallback
          };
          img.src = uri;
        });
      }
      
      // Fallback for non-web platforms
      return { width: 800, height: 600 };
    } catch (error) {
      console.error('Error getting image dimensions:', error);
      return { width: 800, height: 600 };
    }
  }

  /**
   * Check if image processing is supported
   */
  isSupported(): boolean {
    return true; // Always supported in web environment
  }
}

// Export singleton instance
export const webImageProcessor = WebImageProcessor.getInstance();

// Export default for compatibility
export default webImageProcessor; 