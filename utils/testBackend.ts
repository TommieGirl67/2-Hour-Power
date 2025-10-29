import axios from 'axios';

export async function testBackendConnection(): Promise<{
  success: boolean;
  message: string;
  url: string;
}> {
  const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
  if (!backendUrl) {
    return {
      success: false,
      message: 'Missing required environment variable: EXPO_PUBLIC_BACKEND_URL',
      url: ''
    };
  }
  
  try {
    console.log('Testing backend connection to:', backendUrl);
    
    // Test a simple GET request first
    const response = await axios.get(`${backendUrl}/health`, {
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (response.status >= 200 && response.status < 300) {
      const data = response.data;
      return {
        success: true,
        message: `Backend is accessible. Response: ${data}`,
        url: backendUrl
      };
    } else {
      return {
        success: false,
        message: `Backend responded with status: ${backendUrl} ${response.status}`,
        url: backendUrl
      };
    }
  } catch (error: any) {
    console.error('Backend connection test failed:', error);
    return {
      success: false,
      message: `Connection failed: ${error.message}`,
      url: backendUrl
    };
  }
}

export async function testCorsWithOptions(): Promise<{
  success: boolean;
  message: string;
  url: string;
}> {
  const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
  if (!backendUrl) {
    return {
      success: false,
      message: 'Missing required environment variable: EXPO_PUBLIC_BACKEND_URL',
      url: ''
    };
  }
  
  try {
    console.log('Testing CORS with OPTIONS request to:', backendUrl);
    
    // Test OPTIONS request (preflight)
    const response = await axios.options(`${backendUrl}/api/meal-planning/ai-generate`, {
      headers: {
        'Origin': 'http://localhost:8081',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type',
      },
    });
    
    console.log('OPTIONS response status:', response.status);
    console.log('OPTIONS response headers:', response.headers);
    
    if (response.status >= 200 && response.status < 300) {
      return {
        success: true,
        message: `CORS preflight successful. Status: ${response.status}`,
        url: backendUrl
      };
    } else {
      return {
        success: false,
        message: `CORS preflight failed. Status: ${response.status}`,
        url: backendUrl
      };
    }
  } catch (error: any) {
    console.error('CORS test failed:', error);
    return {
      success: false,
      message: `CORS test failed: ${error.message}`,
      url: backendUrl
    };
  }
}
