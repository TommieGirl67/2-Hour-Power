import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { nightscoutService, NightscoutConfig, NightscoutEntry, NightscoutProfile, NightscoutTreatment } from '../services/NightscoutService';

interface NightscoutContextType {
  // Configuration
  isConfigured: boolean;
  isConnected: boolean;
  config: NightscoutConfig | null;
  serverInfo: any;
  
  // Data
  currentGlucose: NightscoutEntry | null;
  glucoseHistory: NightscoutEntry[];
  profile: NightscoutProfile | null;
  treatments: NightscoutTreatment[];
  
  // Loading states
  isLoading: boolean;
  isSyncing: boolean;
  
  // Actions
  initialize: (config: NightscoutConfig) => Promise<boolean>;
  testConnection: () => Promise<boolean>;
  syncData: () => Promise<void>;
  refreshGlucose: () => Promise<void>;
  addCarbs: (carbs: number, notes?: string) => Promise<boolean>;
  addInsulin: (insulin: number, type?: 'Bolus' | 'Correction', notes?: string) => Promise<boolean>;
  addGlucoseReading: (glucose: number, notes?: string) => Promise<boolean>;
  clearConfig: () => Promise<void>;
  
  // Utilities
  getGlucoseTrend: () => 'rising' | 'falling' | 'stable';
  getGlucoseStatus: () => 'low' | 'normal' | 'high' | 'critical';
  getTimeInRange: (hours?: number) => { inRange: number; total: number; percentage: number };
}

const NightscoutContext = createContext<NightscoutContextType | undefined>(undefined);

export const useNightscout = () => {
  const context = useContext(NightscoutContext);
  if (!context) {
    throw new Error('useNightscout must be used within a NightscoutProvider');
  }
  return context;
};

export const NightscoutProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isConfigured, setIsConfigured] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [config, setConfig] = useState<NightscoutConfig | null>(null);
  const [serverInfo, setServerInfo] = useState<any>(null);
  
  const [currentGlucose, setCurrentGlucose] = useState<NightscoutEntry | null>(null);
  const [glucoseHistory, setGlucoseHistory] = useState<NightscoutEntry[]>([]);
  const [profile, setProfile] = useState<NightscoutProfile | null>(null);
  const [treatments, setTreatments] = useState<NightscoutTreatment[]>([]);
  
  const [isLoading, setIsLoading] = useState(true); // Start with loading true
  const [isSyncing, setIsSyncing] = useState(false);

  // Load configuration on mount
  useEffect(() => {
    loadConfig();
    
    // Fallback: ensure loading is set to false after 3 seconds
    const timeout = setTimeout(() => {
      setIsLoading(false);
    }, 3000);
    
    return () => clearTimeout(timeout);
  }, []);

  // Auto-sync data when configured
  useEffect(() => {
    if (isConfigured && isConnected) {
      syncData();
      
      // Set up periodic sync every 5 minutes
      const interval = setInterval(() => {
        refreshGlucose();
      }, 5 * 60 * 1000);
      
      return () => clearInterval(interval);
    }
  }, [isConfigured, isConnected]);

  const loadConfig = async () => {
    try {
      const savedConfig = await nightscoutService.loadConfig();
      if (savedConfig) {
        setConfig(savedConfig);
        setIsConfigured(true);
        
        // Test connection
        const connected = await nightscoutService.testConnection();
        setIsConnected(connected);
        
        if (connected) {
          // Load server info
          const info = await nightscoutService.getServerInfo();
          setServerInfo(info);
        }
      }
    } catch (error) {
      console.error('Failed to load Nightscout config:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const initialize = async (newConfig: NightscoutConfig): Promise<boolean> => {
    setIsLoading(true);
    try {
      const success = await nightscoutService.initialize(newConfig);
      if (success) {
        setConfig(newConfig);
        setIsConfigured(true);
        setIsConnected(true);
        
        // Load server info
        const info = await nightscoutService.getServerInfo();
        setServerInfo(info);
        
        // Initial data sync
        await syncData();
      }
      return success;
    } catch (error) {
      console.error('Failed to initialize Nightscout:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const testConnection = async (): Promise<boolean> => {
    try {
      const connected = await nightscoutService.testConnection();
      setIsConnected(connected);
      return connected;
    } catch (error) {
      console.error('Connection test failed:', error);
      setIsConnected(false);
      return false;
    }
  };

  const syncData = async () => {
    if (!isConfigured || !isConnected) return;
    
    setIsSyncing(true);
    try {
      // Fetch all data in parallel
      const [current, history, profileData, treatmentsData] = await Promise.all([
        nightscoutService.getCurrentGlucose(),
        nightscoutService.getGlucoseHistory(24),
        nightscoutService.getProfile(),
        nightscoutService.getTreatments(24),
      ]);

      setCurrentGlucose(current);
      setGlucoseHistory(history);
      setProfile(profileData);
      setTreatments(treatmentsData);
    } catch (error) {
      console.error('Failed to sync Nightscout data:', error);
    } finally {
      setIsSyncing(false);
    }
  };

  const refreshGlucose = async () => {
    if (!isConfigured || !isConnected) return;
    
    try {
      const current = await nightscoutService.getCurrentGlucose();
      if (current) {
        setCurrentGlucose(current);
        
        // Update history with new reading
        setGlucoseHistory(prev => {
          const filtered = prev.filter(entry => entry._id !== current._id);
          return [current, ...filtered].slice(0, 288); // Keep last 24 hours (288 entries at 5-min intervals)
        });
      }
    } catch (error) {
      console.error('Failed to refresh glucose:', error);
    }
  };

  const addCarbs = async (carbs: number, notes?: string): Promise<boolean> => {
    if (!isConfigured || !isConnected) return false;
    
    try {
      const success = await nightscoutService.addCarbs(carbs, notes);
      if (success) {
        // Refresh treatments
        const treatmentsData = await nightscoutService.getTreatments(24);
        setTreatments(treatmentsData);
      }
      return success;
    } catch (error) {
      console.error('Failed to add carbs:', error);
      return false;
    }
  };

  const addInsulin = async (insulin: number, type: 'Bolus' | 'Correction' = 'Bolus', notes?: string): Promise<boolean> => {
    if (!isConfigured || !isConnected) return false;
    
    try {
      const success = await nightscoutService.addInsulin(insulin, type, notes);
      if (success) {
        // Refresh treatments
        const treatmentsData = await nightscoutService.getTreatments(24);
        setTreatments(treatmentsData);
      }
      return success;
    } catch (error) {
      console.error('Failed to add insulin:', error);
      return false;
    }
  };

  const addGlucoseReading = async (glucose: number, notes?: string): Promise<boolean> => {
    if (!isConfigured || !isConnected) return false;
    
    try {
      const success = await nightscoutService.addGlucoseReading(glucose, notes);
      if (success) {
        // Refresh treatments
        const treatmentsData = await nightscoutService.getTreatments(24);
        setTreatments(treatmentsData);
      }
      return success;
    } catch (error) {
      console.error('Failed to add glucose reading:', error);
      return false;
    }
  };

  const clearConfig = async () => {
    try {
      await nightscoutService.clearConfig();
      setIsConfigured(false);
      setIsConnected(false);
      setConfig(null);
      setServerInfo(null);
      setCurrentGlucose(null);
      setGlucoseHistory([]);
      setProfile(null);
      setTreatments([]);
    } catch (error) {
      console.error('Failed to clear Nightscout config:', error);
    }
  };

  const getGlucoseTrend = (): 'rising' | 'falling' | 'stable' => {
    try {
      if (!currentGlucose) return 'stable';
      
      const direction = currentGlucose.direction;
      switch (direction) {
        case 'DoubleUp':
        case 'SingleUp':
          return 'rising';
        case 'DoubleDown':
        case 'SingleDown':
          return 'falling';
        default:
          return 'stable';
      }
    } catch (error) {
      console.error('Error in getGlucoseTrend:', error);
      return 'stable';
    }
  };

  const getGlucoseStatus = (): 'low' | 'normal' | 'high' | 'critical' => {
    try {
      if (!currentGlucose) return 'normal';
      
      const value = currentGlucose.sgv;
      const targetLow = profile?.store[profile.defaultProfile]?.target_low || 80;
      const targetHigh = profile?.store[profile.defaultProfile]?.target_high || 180;
      
      if (value < 55) return 'critical';
      if (value < targetLow) return 'low';
      if (value > targetHigh) return 'high';
      return 'normal';
    } catch (error) {
      console.error('Error in getGlucoseStatus:', error);
      return 'normal';
    }
  };

  const getTimeInRange = (hours: number = 24): { inRange: number; total: number; percentage: number } => {
    if (!glucoseHistory.length || !profile) {
      return { inRange: 0, total: 0, percentage: 0 };
    }
    
    const targetLow = profile.store[profile.defaultProfile]?.target_low || 80;
    const targetHigh = profile.store[profile.defaultProfile]?.target_high || 180;
    
    const cutoffTime = new Date().getTime() - hours * 60 * 60 * 1000;
    const recentReadings = glucoseHistory.filter(entry => entry.date >= cutoffTime);
    
    const inRange = recentReadings.filter(entry => 
      entry.sgv >= targetLow && entry.sgv <= targetHigh
    ).length;
    
    const total = recentReadings.length;
    const percentage = total > 0 ? (inRange / total) * 100 : 0;
    
    return { inRange, total, percentage };
  };

  const value: NightscoutContextType = {
    isConfigured,
    isConnected,
    config,
    serverInfo,
    currentGlucose,
    glucoseHistory,
    profile,
    treatments,
    isLoading,
    isSyncing,
    initialize,
    testConnection,
    syncData,
    refreshGlucose,
    addCarbs,
    addInsulin,
    addGlucoseReading,
    clearConfig,
    getGlucoseTrend,
    getGlucoseStatus,
    getTimeInRange,
  };

  return (
    <NightscoutContext.Provider value={value}>
      {children}
    </NightscoutContext.Provider>
  );
}; 