import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from '../services/apiClient';
import { learningService } from '../services/LearningService';

interface GlucoseReading {
  id: string;
  value: number;
  trend: 'rising' | 'falling' | 'stable';
  timestamp: Date;
  source: 'dexcom' | 'manual';
}

interface FoodLog {
  id: string;
  description: string;
  carbs: number;
  confidence: number;
  photoUri?: string;
  timestamp: Date;
}

interface ExerciseLog {
  id: string;
  activityType: string;
  duration: number;
  intensity: 'low' | 'moderate' | 'high';
  timestamp: Date;
}

interface InsulinLog {
  id: string;
  type: 'rapid' | 'long';
  units: number;
  timestamp: Date;
}

interface HealthDataContextType {
  currentGlucose: GlucoseReading;
  glucoseHistory: GlucoseReading[];
  foodLogs: FoodLog[];
  exerciseLogs: ExerciseLog[];
  insulinLogs: InsulinLog[];
  nightscoutProfile?: any | null;
  nightscoutUrl?: string | null;
  refresh: () => Promise<void>;
  addGlucoseReading: (reading: Omit<GlucoseReading, 'id'>) => void;
  addFoodLog: (food: Omit<FoodLog, 'id'>) => void;
  addExerciseLog: (exercise: Omit<ExerciseLog, 'id'>) => void;
  addInsulinLog: (insulin: Omit<InsulinLog, 'id'>) => void;
  addMessage: (userMessage: any, botMessage: any) => void;
  extractDataFromMessage: (message: string) => any;
  getDailyStats: () => any;
  getWeeklyAverage: () => any;
  getUserStats: () => any;
  exportData: () => Promise<any>;
  getRecentFoodLogs: (days?: number) => FoodLog[];
}

const HealthDataContext = createContext<HealthDataContextType | undefined>(undefined);

export const useHealthData = () => {
  const context = useContext(HealthDataContext);
  if (!context) {
    throw new Error('useHealthData must be used within a HealthDataProvider');
  }
  return context;
};

export const HealthDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentGlucose, setCurrentGlucose] = useState<GlucoseReading>({
    id: '1',
    value: 120,
    trend: 'stable',
    timestamp: new Date(),
    source: 'dexcom',
  });

  const [glucoseHistory, setGlucoseHistory] = useState<GlucoseReading[]>([]);
  const [foodLogs, setFoodLogs] = useState<FoodLog[]>([]);
  const [exerciseLogs, setExerciseLogs] = useState<ExerciseLog[]>([]);
  const [insulinLogs, setInsulinLogs] = useState<InsulinLog[]>([]);
  const [nightscoutProfile, setNightscoutProfile] = useState<any | null>(null);
  const [nightscoutUrl, setNightscoutUrl] = useState<string | null>(null);

  useEffect(() => {
    // loadStoredData();
    fetchNightscoutData();
    const interval = setInterval(() => {
      fetchNightscoutData();
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const loadStoredData = async () => {
    try {
      const [storedGlucose, storedFood, storedExercise, storedInsulin] = await Promise.all([
        AsyncStorage.getItem('glucoseHistory'),
        AsyncStorage.getItem('foodLogs'),
        AsyncStorage.getItem('exerciseLogs'),
        AsyncStorage.getItem('insulinLogs'),
      ]);

      if (storedGlucose) setGlucoseHistory(JSON.parse(storedGlucose));
      if (storedFood) setFoodLogs(JSON.parse(storedFood));
      if (storedExercise) setExerciseLogs(JSON.parse(storedExercise));
      if (storedInsulin) setInsulinLogs(JSON.parse(storedInsulin));
    } catch (error) {
      // console.error('Error loading stored data:', error);
    }
  };

  const fetchNightscoutData = async () => {
    try {
      const resp = await apiClient.get('/api/nightscout/data');

      if (!resp.data?.success) return;
      const { entries, treatments, profile, url } = resp.data.data || {};
      setNightscoutUrl(url || null);
      setNightscoutProfile(profile || null);

      // Map entries to context shape
      const readings: GlucoseReading[] = (entries || []).map((e: any) => ({
        id: e._id || String(e.date),
        value: e.sgv,
        trend: (() => {
          const dir = String(e.direction || '').toLowerCase();
          if (dir.includes('up')) return 'rising';
          if (dir.includes('down')) return 'falling';
          return 'stable';
        })(),
        timestamp: new Date(e.date || e.dateString || e.sysTime || Date.now()),
        source: 'dexcom',
      }));

      // Sort ascending by time for history, latest as current
      readings.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
      if (readings.length > 0) {
        setGlucoseHistory(readings);
        setCurrentGlucose(readings[readings.length - 1]);
      }

      // Map carb/insulin treatments into local logs if you want to surface them here as well
      const mappedFood: FoodLog[] = (treatments || [])
        .filter((t: any) => typeof t.carbs === 'number')
        .map((t: any, idx: number) => ({
          id: t._id || `carb-${idx}`,
          description: t.notes || t.eventType || 'Meal',
          carbs: t.carbs,
          confidence: 0.9,
          timestamp: new Date(t.created_at || t.timestamp || Date.now()),
        }));
      if (mappedFood.length) setFoodLogs(mappedFood);
    } catch (e) {
      // Swallow errors to avoid UI noise; logs can be added if needed
    }
  };

  const saveToStorage = async (key: string, data: any) => {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      // console.error(`Error saving ${key}:`, error);
    }
  };

  const addGlucoseReading = (reading: Omit<GlucoseReading, 'id'>) => {
    const newReading: GlucoseReading = {
      ...reading,
      id: Date.now().toString(),
    };
    
    setGlucoseHistory(prev => {
      const updated = [...prev, newReading];
      saveToStorage('glucoseHistory', updated);
      return updated;
    });
    
    setCurrentGlucose(newReading);
  };

  const addFoodLog = (food: Omit<FoodLog, 'id'>) => {
    const newFood: FoodLog = {
      ...food,
      id: Date.now().toString(),
    };
    
    setFoodLogs(prev => {
      const updated = [newFood, ...prev];
      saveToStorage('foodLogs', updated);
      return updated;
    });

    // Fire-and-forget: update learning system
    try {
      // Provide recent glucose history for learning correlation
      const recentGlucose = glucoseHistory.slice(-144); // last 12 hours at 5-min intervals
      learningService.updateWithFoodLog(newFood as any, recentGlucose as any);
    } catch {}
  };

  const addExerciseLog = (exercise: Omit<ExerciseLog, 'id'>) => {
    const newExercise: ExerciseLog = {
      ...exercise,
      id: Date.now().toString(),
    };
    
    setExerciseLogs(prev => {
      const updated = [newExercise, ...prev];
      saveToStorage('exerciseLogs', updated);
      return updated;
    });
  };

  const addInsulinLog = (insulin: Omit<InsulinLog, 'id'>) => {
    const newInsulin: InsulinLog = {
      ...insulin,
      id: Date.now().toString(),
    };
    
    setInsulinLogs(prev => {
      const updated = [newInsulin, ...prev];
      saveToStorage('insulinLogs', updated);
      return updated;
    });
  };

  const extractDataFromMessage = (message: string) => {
    const lowerMessage = message.toLowerCase();
    const extracted: any = {};

    // Extract glucose readings
    const glucoseMatch = message.match(/(\d+)\s*mg\/dl|glucose\s*(\d+)|blood\s*sugar\s*(\d+)/i);
    if (glucoseMatch) {
      const value = parseInt(glucoseMatch[1] || glucoseMatch[2] || glucoseMatch[3]);
      extracted.glucose = {
        value,
        timestamp: new Date(),
        source: 'manual',
        trend: 'stable',
      };
    }

    // Extract food/carbs
    const carbMatch = message.match(/(\d+)\s*carbs?|(\d+)\s*grams?\s*of\s*carbs?/i);
    if (carbMatch || lowerMessage.includes('ate') || lowerMessage.includes('meal')) {
      extracted.food = {
        description: message,
        carbs: carbMatch ? parseInt(carbMatch[1] || carbMatch[2]) : 30,
        timestamp: new Date(),
        confidence: 0.8,
      };
    }

    // Extract exercise
    if (lowerMessage.includes('walk') || lowerMessage.includes('run') || lowerMessage.includes('exercise')) {
      const durationMatch = message.match(/(\d+)\s*min/i);
      let activityType = 'Exercise';
      if (lowerMessage.includes('walk')) {
        activityType = 'Walking';
      } else if (lowerMessage.includes('run')) {
        activityType = 'Running';
      }
      extracted.exercise = {
        activityType,
        duration: durationMatch ? parseInt(durationMatch[1]) : 30,
        intensity: 'moderate',
        timestamp: new Date(),
      };
    }

    // Extract insulin
    const insulinMatch = message.match(/(\d+)\s*units?\s*insulin|insulin\s*(\d+)/i);
    if (insulinMatch) {
      extracted.insulin = {
        type: 'rapid',
        units: parseInt(insulinMatch[1] || insulinMatch[2]),
        timestamp: new Date(),
      };
    }

    return extracted;
  };

  const addMessage = (userMessage: any, botMessage: any) => {
    // Store conversation for later analysis
    // console.log('Message added:', { userMessage, botMessage });
  };

  const getDailyStats = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayReadings = glucoseHistory.filter(reading => 
      new Date(reading.timestamp) >= today
    );

    const timeInRange = todayReadings.length > 0 
      ? Math.round((todayReadings.filter(r => r.value >= 70 && r.value <= 180).length / todayReadings.length) * 100)
      : 0;

    const todayMeals = foodLogs.filter(food => 
      new Date(food.timestamp) >= today
    ).length;

    const todayInsulin = insulinLogs.filter(insulin => 
      new Date(insulin.timestamp) >= today
    ).length;

    return {
      timeInRange,
      mealsCount: todayMeals,
      insulinDoses: todayInsulin,
      readingsCount: todayReadings.length,
    };
  };

  const getWeeklyAverage = () => {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const weekReadings = glucoseHistory.filter(reading => 
      new Date(reading.timestamp) >= weekAgo
    );

    const avgGlucose = weekReadings.length > 0
      ? Math.round(weekReadings.reduce((sum, reading) => sum + reading.value, 0) / weekReadings.length)
      : 0;

    return {
      glucose: avgGlucose,
      glucoseTrend: 'stable',
      timeInRange: 75,
    };
  };

  const getUserStats = () => {
    return {
      totalGlucoseReadings: glucoseHistory.length,
      totalMeals: foodLogs.length,
      daysTracking: Math.ceil((Date.now() - new Date('2024-01-01').getTime()) / (1000 * 60 * 60 * 24)),
      averageGlucose: Math.round(glucoseHistory.reduce((sum, r) => sum + r.value, 0) / glucoseHistory.length) || 0,
    };
  };

  const exportData = async () => {
    return {
      glucoseHistory,
      foodLogs,
      exerciseLogs,
      insulinLogs,
      exportedAt: new Date().toISOString(),
    };
  };

  const getRecentFoodLogs = (days: number = 7) => {
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    return foodLogs.filter(food => new Date(food.timestamp) >= cutoffDate);
  };

  return (
    <HealthDataContext.Provider value={{
      currentGlucose,
      glucoseHistory,
      foodLogs,
      exerciseLogs,
      insulinLogs,
      nightscoutProfile,
      nightscoutUrl,
      refresh: fetchNightscoutData,
      addGlucoseReading,
      addFoodLog,
      addExerciseLog,
      addInsulinLog,
      addMessage,
      extractDataFromMessage,
      getDailyStats,
      getWeeklyAverage,
      getUserStats,
      exportData,
      getRecentFoodLogs,
    }}>
      {children}
    </HealthDataContext.Provider>
  );
};