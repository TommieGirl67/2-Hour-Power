import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, TextInput } from 'react-native';
import { Sunrise, Utensils, Moon, TrendingUp, CircleCheck as CheckCircle } from 'lucide-react-native';
import { useTheme } from '../../contexts/ThemeContext';
import ThemedCard from '../common/ThemedCard';
import { useHealthData } from '../../contexts/HealthDataContext';
import { MealPlansApi, MealPlanRow, LoggedMeal } from '../../services/MealPlansApi';

export const TodaysMealsTimeline: React.FC = () => {
  const { colors } = useTheme();
  const { foodLogs } = useHealthData();
  const [plan, setPlan] = useState<MealPlanRow | null>(null);
  const [editingMealId, setEditingMealId] = useState<string | null>(null);
  const [tempCarbs, setTempCarbs] = useState<string>('');

  const getMealIcon = (mealType: string) => {
    switch (mealType) {
      case 'breakfast':
        return <Sunrise size={20} color={colors.gradient[0]} />;
      case 'lunch':
        return <Utensils size={20} color={colors.gradient[1]} />;
      case 'dinner':
        return <Moon size={20} color="#9B59B6" />;
      default:
        return <Utensils size={20} color={colors.textSecondary} />;
    }
  };

  const getImpactIcon = (impact: string) => {
    switch (impact) {
      case 'great':
        return <CheckCircle size={16} color="#00B386" />;
      case 'expected':
        return <TrendingUp size={16} color={colors.gradient[0]} />;
      default:
        return <TrendingUp size={16} color={colors.textSecondary} />;
    }
  };

  const today = new Date();
  today.setHours(0,0,0,0);
  const todaysLogs = foodLogs.filter(f => new Date(f.timestamp) >= today);

  useEffect(() => {
    (async () => {
      try {
        const loaded = await MealPlansApi.getOrCreateTodayPlan();
        setPlan(loaded);
      } catch (e) {
        // Silent fail to avoid breaking UI
      }
    })();
  }, []);

  const handleStartEdit = (meal: LoggedMeal) => {
    setEditingMealId(meal.id);
    setTempCarbs(String(meal.carbs));
  };

  const handleSaveEdit = async (meal: LoggedMeal) => {
    try {
      const carbsNum = parseFloat(tempCarbs);
      const safeCarbs = isNaN(carbsNum) ? meal.carbs : Math.round(carbsNum);
      const updated = await MealPlansApi.updateMealInTodayPlan(meal.id, { carbs: safeCarbs });
      setPlan(updated);
      setEditingMealId(null);
    } catch (e) {
      Alert.alert('Update failed', e instanceof Error ? e.message : 'Could not update meal');
    }
  };

  const handleDelete = async (meal: LoggedMeal) => {
    try {
      const updated = await MealPlansApi.deleteMealFromTodayPlan(meal.id);
      setPlan(updated);
    } catch (e) {
      Alert.alert('Delete failed', e instanceof Error ? e.message : 'Could not delete meal');
    }
  };

  return (
    <ThemedCard style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Today's Meals</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Your logged meals</Text>
      </View>

      {/* Meals Timeline (from Supabase meal_plans) */}
      <View style={styles.timeline}>
        {(!plan || !plan.meals || plan.meals.length === 0) ? (
          <Text style={{ color: colors.textSecondary }}>No meals logged yet.</Text>
        ) : (
          plan.meals.map((meal) => (
            <View key={meal.id} style={styles.mealEntry}>
              <View style={styles.mealLeft}>
                <View style={[styles.mealIconContainer, { backgroundColor: colors.gradient[0] + '20' }]}> 
                  {getMealIcon('lunch')}
                </View>
                <View style={styles.mealInfo}>
                  <View style={styles.mealHeader}>
                    <Text style={[styles.mealType, { color: colors.text }]}>MEAL</Text>
                    <Text style={[styles.mealTime, { color: colors.textSecondary }]}>{new Date(meal.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</Text>
                  </View>
                  <Text style={[styles.mealDescription, { color: colors.text }]}> 
                    {meal.description}
                  </Text>
                  {editingMealId === meal.id ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <TextInput
                        value={tempCarbs}
                        onChangeText={setTempCarbs}
                        keyboardType="numeric"
                        placeholder="carbs"
                        placeholderTextColor={colors.textSecondary}
                        style={[styles.input, { color: colors.text, borderColor: colors.border, width: 100 }]}
                      />
                      <TouchableOpacity onPress={() => handleSaveEdit(meal)}>
                        <Text style={{ color: colors.gradient[0], fontWeight: '600' }}>Save</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => setEditingMealId(null)}>
                        <Text style={{ color: colors.textSecondary }}>Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <Text style={[styles.mealDetails, { color: colors.textSecondary }]}> 
                      {meal.carbs}g carbs
                    </Text>
                  )}
                </View>
              </View>
              <View style={styles.impactSection}>
                <View style={styles.impactHeader}>
                  {getImpactIcon('expected')}
                  <Text style={[styles.impactLabel, { color: colors.gradient[0] }]}>Logged</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  {editingMealId !== meal.id && (
                    <TouchableOpacity onPress={() => handleStartEdit(meal)}>
                      <Text style={{ color: colors.textSecondary }}>Edit</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity onPress={() => handleDelete(meal)}>
                    <Text style={{ color: '#FF6B6B' }}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}
      </View>
    </ThemedCard>
  );
};

const styles = StyleSheet.create({
  container: {
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 22,
  },
  timeline: {
    gap: 12,
    marginBottom: 16,
  },
  mealEntry: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  mealLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    flex: 1,
  },
  mealIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mealInfo: {
    flex: 1,
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  mealType: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  mealTime: {
    fontSize: 11,
    fontWeight: '500',
  },
  mealDescription: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  mealDetails: {
    fontSize: 12,
  },
  impactSection: {
    alignItems: 'flex-end',
  },
  impactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginBottom: 2,
  },
  impactLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  impactDetail: {
    fontSize: 11,
    marginBottom: 1,
    textAlign: 'right',
  },
  impactStatus: {
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'right',
  },
  aiSuggestion: {
    alignItems: 'flex-end',
  },
  aiLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  aiText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'right',
  },
  addMealButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  addMealText: {
    fontSize: 14,
    fontWeight: '600',
  },
});