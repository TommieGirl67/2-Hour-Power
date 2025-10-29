import { Platform } from 'react-native';

/**
 * Safe image processing wrapper to handle jimp errors
 */
export class SafeImageProcessor {
  private static instance: SafeImageProcessor;
  private isProcessing = false;

  static getInstance(): SafeImageProcessor {
    if (!SafeImageProcessor.instance) {
      SafeImageProcessor.instance = new SafeImageProcessor();
    }
    return SafeImageProcessor.instance;
  }

  /**
   * Safely process an image without triggering jimp errors
   */
  async processImage(uri: string): Promise<string | null> {
    if (this.isProcessing) {
      console.warn('Image processing already in progress');
      return null;
    }

    if (!uri || typeof uri !== 'string') {
      console.warn('Invalid image URI provided');
      return null;
    }

    // Skip processing on web to avoid jimp issues
    if (Platform.OS === 'web') {
      console.log('Skipping image processing on web platform');
      return uri;
    }

    this.isProcessing = true;

    try {
      // For now, just return the original URI
      // In a real implementation, you might want to resize or compress the image
      await new Promise(resolve => setTimeout(resolve, 100)); // Simulate processing
      return uri;
    } catch (error) {
      console.error('Error processing image:', error);
      return null;
    } finally {
      this.isProcessing = false;
    }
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
   * Get image dimensions safely
   */
  async getImageDimensions(uri: string): Promise<{ width: number; height: number } | null> {
    if (!this.validateUri(uri)) {
      return null;
    }

    try {
      // For now, return default dimensions
      // In a real implementation, you would load the image and get actual dimensions
      return { width: 800, height: 600 };
    } catch (error) {
      console.error('Error getting image dimensions:', error);
      return null;
    }
  }

  /**
   * Check if image processing is supported on current platform
   */
  isSupported(): boolean {
    return Platform.OS !== 'web';
  }
}

// Export singleton instance
export const safeImageProcessor = SafeImageProcessor.getInstance();

// Export a mock jimp module for web environment
export const mockJimp = {
  read: async (input: any) => {
    console.warn('Jimp is disabled in web environment');
    return {
      resize: () => mockJimp,
      quality: () => mockJimp,
      getBuffer: async () => new ArrayBuffer(0),
    };
  },
};

// Export default for compatibility
export default safeImageProcessor; 