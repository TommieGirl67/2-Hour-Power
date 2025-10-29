import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { MealPlan } from '../services/MealPlanningService';

interface WeeklyCalendarProps {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
  mealPlans: MealPlan[];
}

export const WeeklyCalendar: React.FC<WeeklyCalendarProps> = ({
  selectedDate,
  onDateSelect,
  mealPlans,
}) => {
  const { colors } = useTheme();

  const getWeekDates = () => {
    const today = new Date();
    const currentDay = today.getDay();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - currentDay);

    const weekDates = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      weekDates.push(date);
    }
    return weekDates;
  };

  const weekDates = getWeekDates();
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isSelected = (date: Date) => {
    return date.toDateString() === selectedDate.toDateString();
  };

  const hasMealPlan = (date: Date) => {
    return mealPlans.some(plan => 
      new Date(plan.date).toDateString() === date.toDateString()
    );
  };

  const getMealPlanIndicator = (date: Date) => {
    const plan = mealPlans.find(p => 
      new Date(p.date).toDateString() === date.toDateString()
    );
    
    if (!plan) return null;

    const carbLevel = plan.totalCarbs;
    let indicatorColor = '#00B386'; // Green for low carbs
    if (carbLevel > 150) indicatorColor = '#FF8C00'; // Orange for medium
    if (carbLevel > 200) indicatorColor = '#FF6B6B'; // Red for high

    return (
      <View style={[styles.mealIndicator, { backgroundColor: indicatorColor }]} />
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <Text style={[styles.title, { color: colors.text }]}>This Week</Text>
      
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.calendarContent}
      >
        {weekDates.map((date, index) => {
          const selected = isSelected(date);
          const today = isToday(date);
          
          return (
            <TouchableOpacity
              key={date.toISOString()}
              style={[
                styles.dayContainer,
                selected && [styles.selectedDay, { backgroundColor: colors.gradient[0] }],
                today && !selected && [styles.todayDay, { borderColor: colors.gradient[0] }]
              ]}
              onPress={() => onDateSelect(date)}
            >
              <Text style={[
                styles.dayName,
                { color: selected ? '#FFFFFF' : colors.textSecondary }
              ]}>
                {dayNames[index]}
              </Text>
              
              <Text style={[
                styles.dayNumber,
                { color: selected ? '#FFFFFF' : colors.text },
                today && !selected && { color: colors.gradient[0] }
              ]}>
                {date.getDate()}
              </Text>
              
              {getMealPlanIndicator(date)}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    margin: 20,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  calendarContent: {
    gap: 12,
  },
  dayContainer: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    minWidth: 60,
    position: 'relative',
  },
  selectedDay: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  todayDay: {
    borderWidth: 2,
  },
  dayName: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  dayNumber: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  mealIndicator: {
    position: 'absolute',
    bottom: 4,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});