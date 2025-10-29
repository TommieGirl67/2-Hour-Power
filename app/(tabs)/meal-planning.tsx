import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Dimensions,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { 
  Calendar, 
  Plus, 
  Clock, 
  Target, 
  TrendingUp, 
  ChefHat,
  Sparkles,
  ArrowRight,
  Heart,
  Zap
} from 'lucide-react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { useHealthData } from '../../contexts/HealthDataContext';
import { MealPlanningService, DailyMeal, MealPlan } from '../../services/MealPlanningService';
import { MealPlanningChat } from '../../components/MealPlanningChat';
import { QuickMealActions } from '../../components/meal-planning/QuickMealActions';
import { TodaysMealsTimeline } from '../../components/meal-planning/TodaysMealsTimeline';
import { MealPerformanceAnalytics } from '../../components/meal-planning/MealPerformanceAnalytics';
import { ThemedHeader } from '../../components/common/ThemedHeader';
import ThemedCard from '../../components/common/ThemedCard';
import { testBackendConnection, testCorsWithOptions } from '../../utils/testBackend';

const { width } = Dimensions.get('window');

export default function MealPlanningScreen() {
  // @ts-ignore - Suppressing false positive text string warning
  const { colors } = useTheme();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMealPlan, setCurrentMealPlan] = useState<MealPlan | null>(null);
  const [allMealPlans, setAllMealPlans] = useState<Record<string, MealPlan>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showChat, setShowChat] = useState(false);

  const mealPlanningService = new MealPlanningService();

  useEffect(() => {
    loadMealPlan();
    loadAllMealPlans();
  }, [selectedDate]);

  const loadMealPlan = async () => {
    setIsLoading(true);
    try {
      const plan = await mealPlanningService.getMealPlan(selectedDate);
      setCurrentMealPlan(plan);
    } catch (error) {
      console.error('Error loading meal plan:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadAllMealPlans = async () => {
    try {
      const plans = await mealPlanningService.getAllMealPlans();
      setAllMealPlans(plans);
    } catch (error) {
      console.error('Error loading all meal plans:', error);
    }
  };

  const testBackend = async () => {
    console.log('Testing backend connection...');
    const connectionTest = await testBackendConnection();
    console.log('Connection test result:', connectionTest);

    const corsTest = await testCorsWithOptions();
    console.log('CORS test result:', corsTest);

    alert(`Backend Test Results:\n\nConnection: ${connectionTest.success ? 'SUCCESS' : 'FAILED'}\nMessage: ${connectionTest.message + connectionTest.url}\n\nCORS: ${corsTest.success ? 'SUCCESS' : 'FAILED'}\nMessage: ${corsTest.message}`);
  };

  const generateMealPlan = async () => {
    setIsLoading(true);
    try {
      // Use the new AI meal plan generation with web scraping
      const result = await mealPlanningService.generateAIMealPlan(selectedDate, {
        targetCarbs: 150,
        preferences: ['balanced', 'diabetes-friendly', 'low-carb'],
        restrictions: []
      }, 'default-user'); // Using default user ID for now
      
      setCurrentMealPlan(result.mealPlan);
      await loadAllMealPlans(); // Refresh all plans to update calendar
      
      // Show success message or handle recipes display
      console.log('Generated meal plan with recipes:', result.recipes);
    } catch (error) {
      console.error('Error generating AI meal plan:', error);
      // Fallback to local generation if AI fails
      try {
        const plan = await mealPlanningService.generateDailyMealPlan(selectedDate, {
          targetCarbs: 150,
          preferences: ['balanced', 'diabetes-friendly'],
          restrictions: []
        });
        setCurrentMealPlan(plan);
        await loadAllMealPlans();
      } catch (fallbackError) {
        console.error('Fallback meal plan generation also failed:', fallbackError);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleMealPlanGenerated = async (plan: MealPlan) => {
    setCurrentMealPlan(plan);
    await loadAllMealPlans(); // Refresh all plans to update calendar
    setShowChat(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ThemedHeader
        title="Meal Planning"
        leftContent={
          <View style={styles.headerIconContainer}>
            <ChefHat size={32} color="#FFFFFF" />
          </View>
        }
        // rightContent={
        //   <TouchableOpacity
        //     style={styles.chatButton}
        //     onPress={() => setShowChat(true)}
        //   >
        //     <Sparkles size={24} color="#FFFFFF" />
        //   </TouchableOpacity>
        // }
        titleStyle={styles.headerTitle}
        style={styles.header}
      />
      
      <ScrollView 
        style={[styles.content, { maxWidth: width > 768 ? 768 : '100%', alignSelf: 'center' }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Middle Section: Meal Logging & Quick Actions */}
        <View style={styles.section}>
          <QuickMealActions 
            onAskGlucy={() => setShowChat(true)}
            onOpenChat={() => setShowChat(true)}
          />  
        </View>

        <View style={styles.section}>
          <TodaysMealsTimeline /> 
        </View>

        {/* Bottom Section: Insights & Planning */}
        <View style={styles.section}>
          <MealPerformanceAnalytics 
            onSeeFullAnalysis={() => setShowChat(true)}
            onChatAboutThis={() => setShowChat(true)}
          />
        </View>

      </ScrollView>

      {showChat && (
        <MealPlanningChat
          visible={showChat}
          onClose={() => setShowChat(false)}
          onMealPlanGenerated={handleMealPlanGenerated}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, // Ensure the container takes full height
  },
  header: { // ThemedHeader will handle most of these styles
    // paddingHorizontal, paddingTop, paddingBottom, shadowColor, shadowOffset, shadowOpacity, shadowRadius, elevation are handled by ThemedHeader
  },
  headerIconContainer: { // Renamed from iconContainer to avoid conflict with ThemedHeader's internal structure
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold', // Keep font styles
    color: '#FFFFFF', // Keep font color
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#FFFFFF', // Keep font color
    opacity: 0.9,
    marginTop: 2,
  },
  chatButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    width: '100%',
  },
  section: {
    margin: 20,
  },
});