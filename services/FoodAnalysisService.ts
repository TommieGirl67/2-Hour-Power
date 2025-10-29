import axios from 'axios';

// Use environment variable directly
const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

if (!API_BASE_URL) {
  throw new Error('Missing required environment variable: EXPO_PUBLIC_BACKEND_URL');
}

export interface FoodItem {
  name: string;
  carbs: number;
  protein?: number;
  fat?: number;
  calories?: number;
  servingSize?: string;
  confidence: number;
}

export interface FoodAnalysisResult {
  foods: FoodItem[];
  totalCarbs: number;
  totalProtein?: number;
  totalFat?: number;
  totalCalories?: number;
  overallConfidence: number;
  suggestions: string[];
  estimatedInsulin?: number;
  mealType?: 'breakfast' | 'lunch' | 'dinner' | 'snack';
}

export interface FoodAnalysisResponse {
  success: boolean;
  data: FoodAnalysisResult;
  error?: string;
}

export class FoodAnalysisService {
  static async analyzeFoodImage(imageUri: string, userId?: string): Promise<FoodAnalysisResult> {
    try {
      console.log('Starting food analysis request...');
      
      // Convert image to base64
      const base64Image = await this.imageToBase64(imageUri);
      
      const response = await axios.post<FoodAnalysisResponse>(
        `${API_BASE_URL}/api/food-analysis/analyze`,
        {
          imageData: base64Image
        },
        {
          headers: {
            'Content-Type': 'application/json',
            ...(userId && { 'user-id': userId })
          },
          timeout: 30000 // 30 second timeout for AI analysis
        }
      );

      if (!response.data.success) {
        throw new Error(response.data.error || 'Food analysis failed');
      }

      console.log('Food analysis completed successfully');
      return response.data.data;
    } catch (error) {
      console.error('Food analysis error:', error);
      
      if (axios.isAxiosError(error)) {
        if (error.code === 'ECONNABORTED') {
          throw new Error('Analysis timed out. Please try again.');
        }
        if (error.response?.status === 413) {
          throw new Error('Image file is too large. Please try a smaller image.');
        }
        if (error.response?.status === 400) {
          throw new Error('Invalid image format. Please try again.');
        }
        throw new Error(`Analysis failed: ${error.response?.data?.error || error.message}`);
      }
      
      throw new Error(`Food analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  static async getAnalysisHistory(userId: string, limit: number = 10): Promise<any[]> {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/food-analysis/history?limit=${limit}`,
        {
          headers: {
            'user-id': userId
          }
        }
      );

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to fetch history');
      }

      return response.data.data;
    } catch (error) {
      console.error('Error fetching analysis history:', error);
      throw new Error(`Failed to fetch history: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private static async imageToBase64(imageUri: string): Promise<string> {
    try {
      // If the image is already a base64 string, return it
      if (imageUri.startsWith('data:image/')) {
        return imageUri;
      }
      
      // For file URIs from camera, we'll use a different approach
      // Since we're using expo-camera, the image should be in a format we can work with
      // For now, we'll return the URI as-is and let the backend handle the conversion
      // In a production app, you'd want to use expo-file-system to read the file
      
      // This is a temporary solution - the backend will need to handle file URIs
      return imageUri;
    } catch (error) {
      console.error('Error converting image to base64:', error);
      throw new Error('Failed to process image');
    }
  }

  static async checkServiceHealth(): Promise<boolean> {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/food-analysis/health`, {
        timeout: 5000
      });
      return response.data.success;
    } catch (error) {
      console.error('Food analysis service health check failed:', error);
      return false;
    }
  }
} 