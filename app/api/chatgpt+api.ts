import axios from 'axios';

// Backend API configuration - use environment variable directly
const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

if (!BACKEND_URL) {
  throw new Error('Missing required environment variable: EXPO_PUBLIC_BACKEND_URL');
}

export async function POST(request: Request) {
  try {
    console.log('API route called - starting request processing');
    
    const { message, currentGlucose, userProfile, recentFoodLogs, currentMealPlan, userId, imageData } = await request.json();

    if (!message) {
      return new Response(JSON.stringify({ error: 'Message is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!userId) {
      return new Response(JSON.stringify({ error: 'User ID is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    console.log('Message received:', message);
    console.log('Forwarding to backend API...');

    // If image data is provided, analyze the food first
    let foodAnalysisResult = null;
    if (imageData) {
      try {
        console.log('Image data provided, analyzing food...');
        const { FoodAnalysisService } = await import('../../services/FoodAnalysisService');
        foodAnalysisResult = await FoodAnalysisService.analyzeFoodImage(imageData, userId);
        console.log('Food analysis completed:', foodAnalysisResult);
      } catch (error) {
        console.error('Food analysis failed:', error);
        // Continue without food analysis if it fails
      }
    }

    // Prepare glucose context for backend
    const glucoseContext = {
      currentGlucose,
      recentFoodLogs,
      currentMealPlan,
      userProfile,
      foodAnalysisResult
    };

    // Call backend chat/analyze endpoint
    const backendResponse = await axios.post(`${BACKEND_URL}/api/chat/analyze`, {
      user_id: userId,
      message,
      glucoseContext
    }, {
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (backendResponse.status < 200 || backendResponse.status >= 300) {
      const errorData = backendResponse.data;
      console.error('Backend API error:', errorData);
      return new Response(JSON.stringify({ 
        error: 'Backend service error',
        details: errorData.error || 'Unknown error'
      }), {
        status: backendResponse.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const responseData = backendResponse.data;
    
    if (!responseData.success || !responseData.data?.response) {
      return new Response(JSON.stringify({ error: 'No response from AI service' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    console.log('Successfully received AI response from backend');
    return new Response(JSON.stringify({ message: responseData.data.response }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('API route error:', error);
    
    // Handle JSON parse errors specifically
    if (error instanceof SyntaxError && error.message.includes('JSON')) {
      return new Response(JSON.stringify({ 
        error: 'Invalid JSON in request',
        details: 'The request body could not be parsed as valid JSON'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    return new Response(JSON.stringify({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}