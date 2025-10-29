import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

export interface FoodItem {
  id: string;
  name: string;
  carbsPer100g: number;
  proteinPer100g?: number;
  fatPer100g?: number;
  fiberPer100g?: number;
  glycemicIndex?: number;
  categories: string[];
  imageUrl?: string;
  recipeUrl?: string; // Added recipe URL property
  userRating?: number;
  avgGlucoseImpact?: number;
  portionSize: number; // in grams
}

export interface DailyMeal {
  type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  time: string;
  foods: FoodItem[];
  totalCarbs: number;
  totalCalories: number;
  recommendedInsulin: number;
  preBolusTime: number; // minutes before eating
  confidence: number;
  reasoning: string[];
}

export interface MealPlan {
  id: string;
  date: string;
  meals: DailyMeal[];
  estimatedTimeInRange: number;
  totalCarbs: number;
  totalCalories: number;
  notes?: string;
  createdAt: Date;
}

export interface UserPreferences {
  targetCarbs: number;
  preferences: string[];
  restrictions: string[];
  insulinToCarbRatio?: string;
  targetGlucoseRange?: [number, number];
}

export interface MealRecommendation {
  meal: DailyMeal;
  confidence: number;
  reasoning: string[];
  glucosePrediction: {
    peakTime: number;
    peakValue: number;
    returnToBaseline: number;
  };
}

export class MealPlanningService {
  private static readonly MEAL_PLANS_KEY = 'meal_plans';

  private mockFoods: FoodItem[] = [
    {
      id: '1',
      name: 'Greek Yogurt with Berries',
      carbsPer100g: 15,
      proteinPer100g: 10,
      fatPer100g: 5,
      fiberPer100g: 2,
      glycemicIndex: 35,
      categories: ['breakfast', 'protein', 'low-carb'],
      imageUrl: 'https://images.pexels.com/photos/1099680/pexels-photo-1099680.jpeg?auto=compress&cs=tinysrgb&w=300&h=200&dpr=2',
      recipeUrl: 'https://www.allrecipes.com/recipe/231015/greek-yogurt-with-mixed-berries/',
      portionSize: 200,
      userRating: 4.5,
      avgGlucoseImpact: 25
    },
    {
      id: '2',
      name: 'Grilled Chicken Salad',
      carbsPer100g: 8,
      proteinPer100g: 25,
      fatPer100g: 12,
      fiberPer100g: 4,
      glycemicIndex: 15,
      categories: ['lunch', 'protein', 'low-carb', 'vegetables'],
      imageUrl: 'https://images.pexels.com/photos/1059905/pexels-photo-1059905.jpeg?auto=compress&cs=tinysrgb&w=300&h=200&dpr=2',
      recipeUrl: 'https://www.foodnetwork.com/recipes/grilled-chicken-salad-recipe-1946783',
      portionSize: 300,
      userRating: 4.2,
      avgGlucoseImpact: 15
    },
    {
      id: '3',
      name: 'Quinoa Bowl with Vegetables',
      carbsPer100g: 22,
      proteinPer100g: 8,
      fatPer100g: 6,
      fiberPer100g: 5,
      glycemicIndex: 53,
      categories: ['lunch', 'dinner', 'whole-grains', 'vegetables'],
      imageUrl: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=300&h=200&dpr=2',
      recipeUrl: 'https://www.eatingwell.com/recipe/276451/quinoa-veggie-bowl/',
      portionSize: 250,
      userRating: 4.0,
      avgGlucoseImpact: 35
    },
    {
      id: '4',
      name: 'Salmon with Sweet Potato',
      carbsPer100g: 18,
      proteinPer100g: 22,
      fatPer100g: 14,
      fiberPer100g: 3,
      glycemicIndex: 45,
      categories: ['dinner', 'protein', 'omega-3'],
      imageUrl: 'https://images.pexels.com/photos/1516415/pexels-photo-1516415.jpeg?auto=compress&cs=tinysrgb&w=300&h=200&dpr=2',
      recipeUrl: 'https://www.delish.com/cooking/recipe-ideas/a19636089/baked-salmon-sweet-potato-recipe/',
      portionSize: 280,
      userRating: 4.7,
      avgGlucoseImpact: 30
    },
    {
      id: '5',
      name: 'Oatmeal with Nuts',
      carbsPer100g: 28,
      proteinPer100g: 6,
      fatPer100g: 8,
      fiberPer100g: 4,
      glycemicIndex: 42,
      categories: ['breakfast', 'whole-grains', 'fiber'],
      imageUrl: 'https://images.pexels.com/photos/216951/pexels-photo-216951.jpeg?auto=compress&cs=tinysrgb&w=300&h=200&dpr=2',
      recipeUrl: 'https://www.quaker.com/recipes/overnight-oats-with-nuts-and-seeds',
      portionSize: 200,
      userRating: 4.1,
      avgGlucoseImpact: 40
    },
    {
      id: '6',
      name: 'Apple with Almond Butter',
      carbsPer100g: 20,
      proteinPer100g: 4,
      fatPer100g: 8,
      fiberPer100g: 3,
      glycemicIndex: 38,
      categories: ['snack', 'fruit', 'protein'],
      imageUrl: 'https://images.pexels.com/photos/1092730/pexels-photo-1092730.jpeg?auto=compress&cs=tinysrgb&w=300&h=200&dpr=2',
      recipeUrl: 'https://www.healthline.com/nutrition/apple-with-almond-butter',
      portionSize: 150,
      userRating: 4.3,
      avgGlucoseImpact: 20
    }
  ];

  private formatDateKey(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  async getMealPlan(date: Date): Promise<MealPlan | null> {
    try {
      const dateKey = this.formatDateKey(date);
      const storedPlans = await AsyncStorage.getItem(MealPlanningService.MEAL_PLANS_KEY);
      
      if (!storedPlans) {
        return null;
      }

      const plans: Record<string, any> = JSON.parse(storedPlans);
      const planData = plans[dateKey];
      
      if (!planData) {
        return null;
      }

      // Convert createdAt back to Date object
      return {
        ...planData,
        createdAt: new Date(planData.createdAt)
      };
    } catch (error) {
      console.error('Error loading meal plan:', error);
      return null;
    }
  }

  async saveMealPlan(mealPlan: MealPlan): Promise<void> {
    try {
      const dateKey = this.formatDateKey(new Date(mealPlan.date));
      
      // Get existing plans
      const storedPlans = await AsyncStorage.getItem(MealPlanningService.MEAL_PLANS_KEY);
      const plans: Record<string, MealPlan> = storedPlans ? JSON.parse(storedPlans) : {};
      
      // Add or update the meal plan
      plans[dateKey] = mealPlan;
      
      // Save back to storage
      await AsyncStorage.setItem(MealPlanningService.MEAL_PLANS_KEY, JSON.stringify(plans));
      
      console.log('Meal plan saved successfully for date:', dateKey);
    } catch (error) {
      console.error('Error saving meal plan:', error);
      throw error;
    }
  }

  async generateDailyMealPlan(date: Date, preferences: UserPreferences): Promise<MealPlan> {
    // Simulate AI generation delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    const meals: DailyMeal[] = [
      {
        type: 'breakfast',
        time: '08:00',
        foods: [this.mockFoods[0]], // Greek Yogurt with Berries
        totalCarbs: Math.round(this.mockFoods[0].carbsPer100g * this.mockFoods[0].portionSize / 100),
        totalCalories: 250,
        recommendedInsulin: 2.0,
        preBolusTime: 15,
        confidence: 0.92,
        reasoning: [
          'Low glycemic index for stable morning glucose',
          'High protein content helps with satiety',
          'Matches your successful breakfast patterns'
        ]
      },
      {
        type: 'lunch',
        time: '12:30',
        foods: [this.mockFoods[1]], // Grilled Chicken Salad
        totalCarbs: Math.round(this.mockFoods[1].carbsPer100g * this.mockFoods[1].portionSize / 100),
        totalCalories: 380,
        recommendedInsulin: 1.6,
        preBolusTime: 10,
        confidence: 0.88,
        reasoning: [
          'Very low carb content minimizes glucose spike',
          'High protein and fiber for sustained energy',
          'Excellent choice for midday meal'
        ]
      },
      {
        type: 'dinner',
        time: '18:00',
        foods: [this.mockFoods[3]], // Salmon with Sweet Potato
        totalCarbs: Math.round(this.mockFoods[3].carbsPer100g * this.mockFoods[3].portionSize / 100),
        totalCalories: 420,
        recommendedInsulin: 3.4,
        preBolusTime: 20,
        confidence: 0.85,
        reasoning: [
          'Omega-3 fatty acids support overall health',
          'Complex carbs provide sustained energy',
          'Optimal timing for evening meal'
        ]
      },
      {
        type: 'snack',
        time: '15:30',
        foods: [this.mockFoods[5]], // Apple with Almond Butter
        totalCarbs: Math.round(this.mockFoods[5].carbsPer100g * this.mockFoods[5].portionSize / 100),
        totalCalories: 180,
        recommendedInsulin: 2.0,
        preBolusTime: 10,
        confidence: 0.90,
        reasoning: [
          'Perfect afternoon snack timing',
          'Balanced carbs and protein',
          'Natural sugars with fiber buffer'
        ]
      }
    ];

    const totalCarbs = meals.reduce((sum, meal) => sum + meal.totalCarbs, 0);
    const totalCalories = meals.reduce((sum, meal) => sum + meal.totalCalories, 0);

    const mealPlan: MealPlan = {
      id: Date.now().toString(),
      date: date.toISOString().split('T')[0],
      meals,
      estimatedTimeInRange: 78,
      totalCarbs,
      totalCalories,
      notes: 'AI-generated meal plan optimized for glucose stability',
      createdAt: new Date()
    };

    // Automatically save the generated meal plan
    await this.saveMealPlan(mealPlan);

    return mealPlan;
  }

  async generateMealRecommendations(
    mealType: DailyMeal['type'],
    targetCarbs: number,
    preferences: string[]
  ): Promise<MealRecommendation[]> {
    // Filter foods by meal type and preferences
    const suitableFoods = this.mockFoods.filter(food => 
      food.categories.includes(mealType) || 
      (mealType === 'snack' && food.categories.includes('snack'))
    );

    return suitableFoods.slice(0, 3).map(food => ({
      meal: {
        type: mealType,
        time: this.getDefaultMealTime(mealType),
        foods: [food],
        totalCarbs: Math.round(food.carbsPer100g * food.portionSize / 100),
        totalCalories: Math.round((food.carbsPer100g * 4 + (food.proteinPer100g || 0) * 4 + (food.fatPer100g || 0) * 9) * food.portionSize / 100),
        recommendedInsulin: Math.round(food.carbsPer100g * food.portionSize / 100 / 15 * 10) / 10,
        preBolusTime: food.glycemicIndex && food.glycemicIndex > 50 ? 20 : 15,
        confidence: food.userRating ? food.userRating / 5 : 0.8,
        reasoning: [
          `${food.glycemicIndex && food.glycemicIndex < 55 ? 'Low' : 'Moderate'} glycemic index`,
          `${food.fiberPer100g && food.fiberPer100g > 3 ? 'High fiber content' : 'Good nutritional balance'}`,
          `Matches your ${mealType} preferences`
        ]
      },
      confidence: food.userRating ? food.userRating / 5 : 0.8,
      reasoning: [
        `Based on your past success with similar foods`,
        `Optimized for ${targetCarbs}g carb target`,
        `Predicted glucose impact: ${food.avgGlucoseImpact || 25}mg/dL`
      ],
      glucosePrediction: {
        peakTime: food.glycemicIndex && food.glycemicIndex > 50 ? 60 : 90,
        peakValue: 120 + (food.avgGlucoseImpact || 25),
        returnToBaseline: food.glycemicIndex && food.glycemicIndex > 50 ? 180 : 150
      }
    }));
  }

  private getDefaultMealTime(mealType: DailyMeal['type']): string {
    switch (mealType) {
      case 'breakfast': return '08:00';
      case 'lunch': return '12:30';
      case 'dinner': return '18:00';
      case 'snack': return '15:30';
      default: return '12:00';
    }
  }

  async updateMealOutcome(
    mealPlanId: string,
    mealType: DailyMeal['type'],
    outcome: {
      actualCarbs: number;
      actualInsulin: number;
      glucoseBefore: number;
      glucosePeak: number;
      glucose2hAfter: number;
      userSatisfaction: number;
    }
  ): Promise<void> {
    // In real implementation, save outcome to Supabase and update learning patterns
    console.log('Updating meal outcome:', { mealPlanId, mealType, outcome });
  }

  async getAllMealPlans(): Promise<Record<string, MealPlan>> {
    try {
      const storedPlans = await AsyncStorage.getItem(MealPlanningService.MEAL_PLANS_KEY);
      if (!storedPlans) {
        return {};
      }

      const plans: Record<string, any> = JSON.parse(storedPlans);
      
      // Convert createdAt back to Date objects
      Object.keys(plans).forEach(key => {
        plans[key].createdAt = new Date(plans[key].createdAt);
      });

      return plans;
    } catch (error) {
      console.error('Error loading all meal plans:', error);
      return {};
    }
  }

  async deleteMealPlan(date: Date): Promise<void> {
    try {
      const dateKey = this.formatDateKey(date);
      const storedPlans = await AsyncStorage.getItem(MealPlanningService.MEAL_PLANS_KEY);
      
      if (!storedPlans) {
        return;
      }

      const plans: Record<string, MealPlan> = JSON.parse(storedPlans);
      delete plans[dateKey];
      
      await AsyncStorage.setItem(MealPlanningService.MEAL_PLANS_KEY, JSON.stringify(plans));
      console.log('Meal plan deleted for date:', dateKey);
    } catch (error) {
      console.error('Error deleting meal plan:', error);
      throw error;
    }
  }

  async generateAIMealPlan(
    date: Date,
    preferences: UserPreferences,
    userId: string
  ): Promise<{ mealPlan: MealPlan; recipes: any[] }> {
    try {
      // Use environment variable directly
      const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL;
      if (!backendUrl) {
        throw new Error('Missing required environment variable: EXPO_PUBLIC_BACKEND_URL');
      }
      console.log('backendUrl', backendUrl);
      
      const response = await axios.post(`${backendUrl}/api/meal-planning/ai-generate`, {
        user_id: userId,
        targetDate: this.formatDateKey(date),
        preferences: preferences.preferences,
        restrictions: preferences.restrictions,
        targetCarbs: preferences.targetCarbs || 30,
        diabetesType: 'type1' // Default, can be made configurable
      }, {
        headers: {  
          'Content-Type': 'application/json',
        },
        timeout: 30000, // 30 second timeout
      });
      // console.log('response', response.data);
      const result = response.data;
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to generate meal plan');
      }

      // Convert the backend response to our frontend format
      let backendMealPlan = result.data.savedMealPlan;
      if (!backendMealPlan) {
        // Fallback: create a dummy meal plan using the AI meal plan text and recipes
        backendMealPlan = {
          id: Date.now().toString(),
          date: date.toISOString().split('T')[0],
          meals: [],
          estimatedTimeInRange: 0,
          totalCarbs: 0,
          totalCalories: 0,
          notes: result.data.mealPlan,
          created_at: new Date().toISOString(),
        };
      }
      const frontendMealPlan: MealPlan = {
        id: backendMealPlan.id,
        date: backendMealPlan.date,
        meals: backendMealPlan.meals,
        estimatedTimeInRange: backendMealPlan.estimatedTimeInRange,
        totalCarbs: backendMealPlan.totalCarbs,
        totalCalories: backendMealPlan.totalCalories,
        notes: backendMealPlan.notes,
        createdAt: new Date(backendMealPlan.created_at),
      };

      // Save the generated meal plan locally
      await this.saveMealPlan(frontendMealPlan);

      return {
        mealPlan: frontendMealPlan,
        recipes: result.data.recipes
      };
    } catch (error) {
      console.error('Error generating AI meal plan:', error);
      if (axios.isAxiosError(error)) {
        if (error.code === 'ECONNABORTED') {
          throw new Error('Request timeout - the server took too long to respond');
        } else if (error.response) {
          throw new Error(`Server error: ${error.response.status} - ${error.response.data?.error || 'Unknown error'}`);
        } else if (error.request) {
          console.error('CORS or network issue. Request details:', error.request);
          console.error('Backend URL being used:', process.env.EXPO_PUBLIC_BACKEND_URL);
          throw new Error('Network error - CORS issue or unable to connect to the server');
        }
      }
      throw error;
    }
  }
}