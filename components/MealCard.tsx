import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  ColorValue,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Clock, Target, Zap, CreditCard as Edit3, Check, TrendingUp, Info, ExternalLink } from 'lucide-react-native';
import * as WebBrowser from 'expo-web-browser';
import { useTheme } from '../contexts/ThemeContext';
import { DailyMeal } from '../services/MealPlanningService';
import ThemedCard from './common/ThemedCard';

interface MealCardProps {
  meal: DailyMeal;
  onEdit: (meal: DailyMeal) => void;
  onConfirm: (meal: DailyMeal) => void;
  showInsulinTiming: boolean;
}

export const MealCard: React.FC<MealCardProps> = ({
  meal,
  onEdit,
  onConfirm,
  showInsulinTiming,
}) => {
  const { colors } = useTheme();

  const getMealTypeColor = (type: string) => {
    switch (type) { // Use theme colors for consistency
      case 'breakfast': return colors.warning;
      case 'lunch': return colors.success;
      case 'dinner': return colors.info; // Using info for dinner, adjust as needed
      case 'snack': return '#FF6B6B';
      default: return colors.gradient[0];
    }
  };

  const getMealTypeIcon = (type: string) => {
    const color = getMealTypeColor(type);
    return <Target size={20} color={color} />;
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const getInsulinTiming = () => {
    const mealTime = new Date(`2000-01-01T${meal.time}:00`);
    const insulinTime = new Date(mealTime.getTime() - meal.preBolusTime * 60000);
    const timeString = insulinTime.toTimeString().slice(0, 5);
    return formatTime(timeString);
  };

  const openRecipe = async (recipeUrl: string) => {
    try {
      await WebBrowser.openBrowserAsync(recipeUrl);
    } catch (error) {
      console.error('Error opening recipe:', error);
      Alert.alert('Error', 'Unable to open recipe. Please try again later.');
    }
  };

  return (
    <ThemedCard style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.mealInfo}>
          <View style={styles.mealTypeContainer}>
            {getMealTypeIcon(meal.type)}
            <Text style={[styles.mealType, { color: colors.text }]}>
              {meal.type.charAt(0).toUpperCase() + meal.type.slice(1)}
            </Text>
          </View>
          <Text style={[styles.mealTime, { color: colors.textSecondary }]}>
            {formatTime(meal.time)}
          </Text>
        </View>
        
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.actionButton} onPress={() => onEdit(meal)}>
            <Edit3 size={16} color={colors.gradient[0]} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Food Items */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.foodsContainer}
        contentContainerStyle={styles.foodsContent}
      >
        {meal.foods.map((food, index) => (
          <TouchableOpacity
            key={food.id}
            style={[styles.foodItem, { backgroundColor: colors.background }]}
            onPress={() => food.recipeUrl && openRecipe(food.recipeUrl)}
            activeOpacity={food.recipeUrl ? 0.7 : 1}
          >
            <Image 
              source={{ uri: food.imageUrl }} 
              style={styles.foodImage}
              resizeMode="cover"
            />
            <View style={styles.foodInfo}>
              <View style={styles.foodNameContainer}>
                <Text style={[styles.foodName, { color: colors.text }]} numberOfLines={2}>
                  {food.name}
                </Text>
                {food.recipeUrl && (
                  <ExternalLink size={14} color={colors.gradient[0]} style={styles.recipeIcon} />
                )}
              </View>
              <Text style={[styles.foodCarbs, { color: colors.textSecondary }]}>
                {Math.round(food.carbsPer100g * food.portionSize / 100)}g carbs
              </Text>
              {food.recipeUrl && (
                <Text style={[styles.recipeHint, { color: colors.gradient[0] }]}>
                  Tap for recipe
                </Text>
              )}
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Nutrition Summary */}
      <View style={styles.nutritionSummary}>
        <View style={styles.nutritionItem}>
          <View style={[styles.nutritionIcon, { backgroundColor: colors.gradient[0] + '20' }]}>
            <Target size={16} color={colors.gradient[0]} />
          </View>
          <View>
            <Text style={[styles.nutritionValue, { color: colors.text }]}>
              {meal.totalCarbs}g
            </Text>
            <Text style={[styles.nutritionLabel, { color: colors.textSecondary }]}>
              Carbs
            </Text>
          </View>
        </View>

        <View style={styles.nutritionItem}>
          <View style={[styles.nutritionIcon, { backgroundColor: '#FF8C00' + '20' }]}>
            <Zap size={16} color="#FF8C00" />
          </View>
          <View>
            <Text style={[styles.nutritionValue, { color: colors.text }]}>
              {meal.totalCalories}
            </Text>
            <Text style={[styles.nutritionLabel, { color: colors.textSecondary }]}>
              Calories
            </Text>
          </View>
        </View>

        <View style={styles.nutritionItem}>
          <View style={[styles.nutritionIcon, { backgroundColor: '#9B59B6' + '20' }]}>
            <TrendingUp size={16} color="#9B59B6" />
          </View>
          <View>
            <Text style={[styles.nutritionValue, { color: colors.text }]}>
              {Math.round(meal.confidence * 100)}%
            </Text>
            <Text style={[styles.nutritionLabel, { color: colors.textSecondary }]}>
              Confidence
            </Text>
          </View>
        </View>
      </View>

      {/* Insulin Timing */}
      {showInsulinTiming && (
        <View style={[styles.insulinTiming, { backgroundColor: colors.background }]}>
          <View style={styles.insulinHeader}>
            <Clock size={16} color={colors.gradient[0]} />
            <Text style={[styles.insulinTitle, { color: colors.text }]}>
              Insulin Timing
            </Text>
          </View>
          
          <View style={styles.insulinDetails}>
            <View style={styles.insulinItem}>
              <Text style={[styles.insulinLabel, { color: colors.textSecondary }]}>
                Dose at:
              </Text>
              <Text style={[styles.insulinValue, { color: colors.gradient[0] }]}>
                {getInsulinTiming()}
              </Text>
            </View>
            
            <View style={styles.insulinItem}>
              <Text style={[styles.insulinLabel, { color: colors.textSecondary }]}>
                Amount:
              </Text>
              <Text style={[styles.insulinValue, { color: colors.gradient[0] }]}>
                {meal.recommendedInsulin} units
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* AI Reasoning */}
      <View style={[styles.reasoningContainer, { backgroundColor: colors.background }]}>
        <View style={styles.reasoningHeader}>
          <Info size={16} color={colors.gradient[0]} />
          <Text style={[styles.reasoningTitle, { color: colors.text }]}>
            Why this meal?
          </Text>
        </View>
        
        {meal.reasoning.slice(0, 2).map((reason, index) => (
          <Text key={index} style={[styles.reasoningText, { color: colors.textSecondary }]}>
            • {reason}
          </Text>
        ))}
      </View>

      {/* Action Button */}
      <TouchableOpacity style={styles.confirmButton} onPress={() => onConfirm(meal)}>
        <LinearGradient
          colors={colors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.confirmButtonGradient}
        >
          <Check size={20} color="#FFFFFF" />
          <Text style={styles.confirmButtonText}>Confirm Meal Plan</Text>
        </LinearGradient>
      </TouchableOpacity> 
    </ThemedCard>
  );
};

const styles = StyleSheet.create({
  container: {
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  mealInfo: {
    flex: 1,
  },
  mealTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  mealType: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  mealTime: {
    fontSize: 14,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 102, 204, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  foodsContainer: {
    marginBottom: 16,
  },
  foodsContent: {
    gap: 12,
    paddingRight: 20,
  },
  foodItem: {
    width: 140,
    borderRadius: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  foodImage: {
    width: '100%',
    height: 80,
    borderRadius: 8,
    marginBottom: 8,
  },
  foodInfo: {
    gap: 4,
  },
  foodNameContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 4,
  },
  foodName: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 18,
    flex: 1,
  },
  recipeIcon: {
    marginTop: 2,
  },
  foodCarbs: {
    fontSize: 12,
  },
  recipeHint: {
    fontSize: 10,
    fontWeight: '600',
    fontStyle: 'italic',
  },
  nutritionSummary: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  nutritionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nutritionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  nutritionValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  nutritionLabel: {
    fontSize: 12,
  },
  insulinTiming: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  insulinHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  insulinTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  insulinDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  insulinItem: {
    alignItems: 'center',
  },
  insulinLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  insulinValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  reasoningContainer: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  reasoningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  reasoningTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  reasoningText: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 4,
  },
  confirmButton: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  confirmButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});