import AsyncStorage from '@react-native-async-storage/async-storage';

export type TimeOfDayBucket = 'morning' | 'afternoon' | 'evening' | 'overnight';

export interface GlucoseReading {
  id: string;
  value: number; // mg/dL
  trend: 'rising' | 'falling' | 'stable';
  timestamp: Date;
}

export interface FoodLog {
  id: string;
  description: string;
  carbs: number; // grams
  confidence: number; // 0..1
  timestamp: Date;
}

export interface InsulinLog {
  id: string;
  type: 'rapid' | 'long';
  units: number;
  timestamp: Date;
}

type FoodImpact = {
  count: number;
  avgPeak: number; // mg/dL increase above pre-meal baseline
  avgDurationMin: number;
};

type FoodPattern = Record<string, FoodImpact>;

type RatioByMeal = {
  breakfast: number | null;
  lunch: number | null;
  dinner: number | null;
};

type CorrectionByTime = {
  morning: number | null;
  afternoon: number | null;
  evening: number | null;
  overnight: number | null;
};

export interface UserLearningState {
  // Insulin sensitivity patterns
  correctionFactor: CorrectionByTime;
  insulinToCarbRatio: RatioByMeal;
  // Food responses
  foodResponses: FoodPattern; // key: normalized food name
  // Circadian
  dawnPhenomenon: {
    avgRise: number; // mg/dL
    startHour: number; // 0..23
    peakHour: number; // 0..23
  } | null;
  // Exercise impacts (simple placeholder)
  exerciseImpactMgdl: number | null;
  // Confidence
  dataPoints: number; // total events learned from
  lastUpdated: string; // ISO
}

const STORAGE_KEY = 'user_learning_v1';

function getTimeBucket(date: Date): TimeOfDayBucket {
  const h = date.getHours();
  if (h >= 6 && h < 12) return 'morning';
  if (h >= 12 && h < 18) return 'afternoon';
  if (h >= 18 && h < 24) return 'evening';
  return 'overnight';
}

function normalizeFoodName(name: string): string {
  return name.toLowerCase().trim();
}

export class LearningService {
  private state: UserLearningState | null = null;
  private static instance: LearningService | null = null;

  static getInstance(): LearningService {
    if (!LearningService.instance) {
      LearningService.instance = new LearningService();
    }
    return LearningService.instance;
  }

  async load(): Promise<UserLearningState> {
    if (this.state) return this.state;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        this.state = JSON.parse(raw);
        return this.state!;
      }
    } catch {}
    this.state = {
      correctionFactor: { morning: null, afternoon: null, evening: null, overnight: null },
      insulinToCarbRatio: { breakfast: null, lunch: null, dinner: null },
      foodResponses: {},
      dawnPhenomenon: null,
      exerciseImpactMgdl: null,
      dataPoints: 0,
      lastUpdated: new Date().toISOString(),
    };
    return this.state;
  }

  private async save() {
    if (!this.state) return;
    this.state.lastUpdated = new Date().toISOString();
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  }

  // Learn from a meal log by correlating with glucose readings
  async updateWithFoodLog(foodLog: FoodLog, glucoseHistory: GlucoseReading[]): Promise<void> {
    const state = await this.load();
    const windowStart = new Date(foodLog.timestamp.getTime() - 20 * 60 * 1000); // 20 min before
    const windowEnd = new Date(foodLog.timestamp.getTime() + 3 * 60 * 60 * 1000); // 3h after
    const inWindow = glucoseHistory.filter((g) => g.timestamp >= windowStart && g.timestamp <= windowEnd);
    if (inWindow.length < 2) return; // not enough data

    // Baseline = closest reading before or at meal time
    const baseline = [...glucoseHistory]
      .filter((g) => g.timestamp <= foodLog.timestamp)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0]?.value;
    if (!baseline) return;

    const peak = inWindow.reduce((max, g) => Math.max(max, g.value), -Infinity);
    const peakRise = Math.max(0, peak - baseline);

    // Rough duration: time until value returns within 10 mg/dL of baseline
    let durationMin = 60; // default
    for (let i = 0; i < inWindow.length; i++) {
      if (Math.abs(inWindow[i].value - baseline) <= 10 && inWindow[i].timestamp > foodLog.timestamp) {
        durationMin = Math.round((inWindow[i].timestamp.getTime() - foodLog.timestamp.getTime()) / 60000);
        break;
      }
    }

    // Update food response database using first keyword of description as proxy
    const key = normalizeFoodName(foodLog.description.split(',')[0]);
    const existing = state.foodResponses[key] || { count: 0, avgPeak: 0, avgDurationMin: 0 };
    const newCount = existing.count + 1;
    state.foodResponses[key] = {
      count: newCount,
      avgPeak: (existing.avgPeak * existing.count + peakRise) / newCount,
      avgDurationMin: (existing.avgDurationMin * existing.count + durationMin) / newCount,
    };

    state.dataPoints += 1;
    await this.save();
  }

  // Learn correction factor from spontaneous corrections (very rough heuristic)
  async updateWithCorrection(glucoseBefore: number, glucoseAfter90min: number, unitsGiven: number, at: Date): Promise<void> {
    if (unitsGiven <= 0) return;
    const state = await this.load();
    const drop = Math.max(0, glucoseBefore - glucoseAfter90min);
    if (drop <= 0) return;
    const sensitivity = Math.round((drop / unitsGiven) * 10) / 10; // mg/dL per unit
    const bucket = getTimeBucket(at);
    const prev = state.correctionFactor[bucket] || sensitivity;
    // Exponential moving average
    state.correctionFactor[bucket] = Math.round((0.7 * prev + 0.3 * sensitivity) * 10) / 10;
    state.dataPoints += 1;
    await this.save();
  }

  // Suggest insulin for a meal using either learned ratio or provided profile ratio
  async getInsulinSuggestion(params: {
    carbs: number;
    currentGlucose?: number;
    targetGlucose?: number;
    profileICR?: number | string | null;
    time: Date;
  }): Promise<{ units: number | null; reasoning: string; confidence: number }>
  {
    const state = await this.load();

    // Derive ratio
    let ratio: number | null = null;
    if (typeof params.profileICR === 'number') ratio = params.profileICR;
    if (!ratio && typeof params.profileICR === 'string') {
      const n = parseFloat(params.profileICR.replace(/[^0-9.]/g, ''));
      ratio = isNaN(n) || n <= 0 ? null : n;
    }

    // Fallback heuristic if no ratio available
    if (!ratio) {
      const bucket = getTimeBucket(params.time);
      // Infer a rough ratio from correction factor if present
      const cf = state.correctionFactor[bucket] || 45; // mg/dL per unit
      // Approximate carb impact 4 mg/dL per gram → ratio ~ cf/4
      ratio = Math.max(5, Math.min(20, Math.round(cf / 4)));
    }

    const carbUnits = params.carbs / (ratio || 10);

    let correctionUnits = 0;
    let reasoningParts: string[] = [`carb bolus from ${params.carbs}g with I:C ${Math.round((ratio || 10) * 10) / 10}:1`];
    if (params.currentGlucose && params.targetGlucose) {
      const bucket = getTimeBucket(params.time);
      const cf = state.correctionFactor[bucket] || 45;
      const over = Math.max(0, params.currentGlucose - params.targetGlucose);
      correctionUnits = over / cf;
      reasoningParts.push(`+ correction using CF ~${cf}`);
    }

    // Conservative adjustment until more data points
    const confidence = Math.max(0.3, Math.min(0.95, 0.4 + state.dataPoints / 100));
    const total = (carbUnits + correctionUnits) * (0.9 + (confidence - 0.4) * 0.2); // slightly conservative when low confidence

    return {
      units: Math.round(total * 20) / 20, // 0.05 increments
      reasoning: reasoningParts.join(' '),
      confidence: Math.round(confidence * 100) / 100,
    };
  }

  // Provide insight lists based on learned food responses
  async getFoodImpactInsights(): Promise<{ inRange: { name: string; note: string }[]; spiky: { name: string; note: string }[] }>{
    const state = await this.load();
    const entries = Object.entries(state.foodResponses);
    if (entries.length === 0) return { inRange: [], spiky: [] };
    // Thresholds: peak < 40 = in range; peak > 60 = spiky
    const inRange = entries
      .filter(([, v]) => v.avgPeak <= 40)
      .sort((a, b) => a[1].avgPeak - b[1].avgPeak)
      .slice(0, 5)
      .map(([name, v]) => ({ name, note: `avg +${Math.round(v.avgPeak)} mg/dL` }));
    const spiky = entries
      .filter(([, v]) => v.avgPeak >= 60)
      .sort((a, b) => b[1].avgPeak - a[1].avgPeak)
      .slice(0, 5)
      .map(([name, v]) => ({ name, note: `avg +${Math.round(v.avgPeak)} mg/dL` }));
    return { inRange, spiky };
  }

  async getPatternSummary(): Promise<string> {
    const state = await this.load();
    const cfMorning = state.correctionFactor.morning || '—';
    const foodsLearned = Object.keys(state.foodResponses).length;
    return `Learned CF (morning): ${cfMorning}. Tracked ${foodsLearned} foods. Data points: ${state.dataPoints}.`;
  }
}

export const learningService = LearningService.getInstance();

