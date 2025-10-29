import { supabase } from './supabase';

export interface DetectedFoodItem {
  name: string;
  carbs: number;
  confidence: number;
}

export interface LoggedMeal {
  id: string;
  timestamp: string;
  description: string;
  carbs: number;
  confidence?: number;
  units?: number | null;
  foods?: DetectedFoodItem[];
}

export interface MealPlanRow {
  id: string;
  user_id: string;
  date: string; // YYYY-MM-DD
  meals: LoggedMeal[];
  totalCarbs: number;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

function formatDateKey(date: Date): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function getUserId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.id) throw new Error('User not authenticated');
  return user.id;
}

export const MealPlansApi = {
  async getTodayPlan(): Promise<MealPlanRow | null> {
    const userId = await getUserId();
    const today = formatDateKey(new Date());
    const { data, error } = await supabase
      .from('meal_plans')
      .select('*')
      .eq('user_id', userId)
      .eq('date', today)
      .single();
    if (error) return null;
    return data as unknown as MealPlanRow;
  },

  async createTodayPlan(): Promise<MealPlanRow> {
    const userId = await getUserId();
    const today = formatDateKey(new Date());
    const initial: Omit<MealPlanRow, 'id'> = {
      user_id: userId,
      date: today,
      meals: [],
      totalCarbs: 0,
      notes: null,
    };
    const { data, error } = await supabase
      .from('meal_plans')
      .insert([initial])
      .select()
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to create meal plan');
    return data as unknown as MealPlanRow;
  },

  async getOrCreateTodayPlan(): Promise<MealPlanRow> {
    const existing = await this.getTodayPlan();
    if (existing) return existing;
    return this.createTodayPlan();
  },

  async addMealToTodayPlan(meal: Omit<LoggedMeal, 'id'>): Promise<MealPlanRow> {
    const plan = await this.getOrCreateTodayPlan();
    const generateId = () => {
      // Prefer crypto.randomUUID if available; otherwise fallback to timestamp-based ID
      try {
        // @ts-ignore
        if (typeof crypto !== 'undefined' && crypto?.randomUUID) {
          // @ts-ignore
          return crypto.randomUUID();
        }
      } catch {}
      return `meal-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    };
    const newMeal: LoggedMeal = { ...meal, id: generateId() };
    const meals = [...(plan.meals || []), newMeal];
    const totalCarbs = Math.round(meals.reduce((s, m) => s + (Number(m.carbs) || 0), 0));
    const { data, error } = await supabase
      .from('meal_plans')
      .update({ meals, totalCarbs })
      .eq('id', plan.id)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to add meal');
    return data as unknown as MealPlanRow;
  },

  async updateMealInTodayPlan(mealId: string, updates: Partial<LoggedMeal>): Promise<MealPlanRow> {
    const plan = await this.getOrCreateTodayPlan();
    const meals = (plan.meals || []).map(m => m.id === mealId ? { ...m, ...updates } : m);
    const totalCarbs = Math.round(meals.reduce((s, m) => s + (Number(m.carbs) || 0), 0));
    const { data, error } = await supabase
      .from('meal_plans')
      .update({ meals, totalCarbs })
      .eq('id', plan.id)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to update meal');
    return data as unknown as MealPlanRow;
  },

  async deleteMealFromTodayPlan(mealId: string): Promise<MealPlanRow> {
    const plan = await this.getOrCreateTodayPlan();
    const meals = (plan.meals || []).filter(m => m.id !== mealId);
    const totalCarbs = Math.round(meals.reduce((s, m) => s + (Number(m.carbs) || 0), 0));
    const { data, error } = await supabase
      .from('meal_plans')
      .update({ meals, totalCarbs })
      .eq('id', plan.id)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to delete meal');
    return data as unknown as MealPlanRow;
  },
};


