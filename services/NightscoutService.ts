import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

export interface NightscoutConfig {
  url: string;
  apiSecret?: string;
  token?: string;
}

export interface NightscoutEntry {
  _id: string;
  sgv: number;
  date: number;
  dateString: string;
  trend: number;
  direction: string;
  device: string;
  type: string;
  utcOffset: number;
  sysTime: string;
}

export interface NightscoutProfile {
  _id: string;
  startDate: string;
  defaultProfile: string;
  store: {
    [key: string]: {
      dia: number;
      carbratio: number;
      carbs_hr: number;
      delay: number;
      sens: number;
      target_low: number;
      target_high: number;
      startDate: string;
      timezone: string;
      units: string;
    };
  };
}

export interface NightscoutTreatment {
  _id: string;
  eventType: string;
  created_at: string;
  timestamp: string;
  enteredBy: string;
  notes?: string;
  carbs?: number;
  insulin?: number;
  glucose?: number;
  glucoseType?: string;
}

class NightscoutService {
  private config: NightscoutConfig | null = null;
  private baseUrl: string = '';
  private headers: Record<string, string> = {};

  async initialize(config: NightscoutConfig): Promise<boolean> {
    try {
      this.config = config;
      this.baseUrl = config.url.replace(/\/$/, ''); // Remove trailing slash
      
      // Set up headers
      this.headers = {
        'Content-Type': 'application/json',
      };

      if (config.apiSecret) {
        this.headers['api-secret'] = config.apiSecret;
      } else if (config.token) {
        this.headers['Authorization'] = `Bearer ${config.token}`;
      }

      // Test connection
      const isConnected = await this.testConnection();
      if (isConnected) {
        await this.saveConfig(config);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to initialize Nightscout service:', error);
      return false;
    }
  }

  async loadConfig(): Promise<NightscoutConfig | null> {
    try {
      const config = await AsyncStorage.getItem('nightscout_config');
      if (config) {
        this.config = JSON.parse(config);
        this.baseUrl = this.config!.url.replace(/\/$/, '');
        this.headers = {
          'Content-Type': 'application/json',
        };
        if (this.config!.apiSecret) {
          this.headers['api-secret'] = this.config!.apiSecret;
        } else if (this.config!.token) {
          this.headers['Authorization'] = `Bearer ${this.config!.token}`;
        }
        return this.config;
      }
      return null;
    } catch (error) {
      console.error('Failed to load Nightscout config:', error);
      return null;
    }
  }

  private async saveConfig(config: NightscoutConfig): Promise<void> {
    try {
      await AsyncStorage.setItem('nightscout_config', JSON.stringify(config));
    } catch (error) {
      console.error('Failed to save Nightscout config:', error);
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.baseUrl}/api/v1/status.json`, {
        headers: this.headers,
      });
      return response.status === 200;
    } catch (error) {
      console.error('Nightscout connection test failed:', error);
      return false;
    }
  }

  async getCurrentGlucose(): Promise<NightscoutEntry | null> { 
    try {
      const response = await axios.get(`${this.baseUrl}/api/v1/entries.json?count=1`, {
        headers: this.headers,
      });

      if (response.status !== 200) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const entries: NightscoutEntry[] = response.data;
      return entries.length > 0 ? entries[0] : null;
    } catch (error) {
      console.error('Failed to fetch current glucose:', error);
      return null;
    }
  }

  async getGlucoseHistory(hours: number = 24): Promise<NightscoutEntry[]> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/api/v1/entries.json?count=${hours * 12}`, // Assuming 5-minute intervals
        {
          headers: this.headers,
        }
      );

      if (response.status !== 200) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const entries: NightscoutEntry[] = response.data;
      return entries.sort((a, b) => b.date - a.date); // Sort by date descending
    } catch (error) {
      console.error('Failed to fetch glucose history:', error);
      return [];
    }
  }

  async getProfile(): Promise<NightscoutProfile | null> {
    try {
      const response = await axios.get(`${this.baseUrl}/api/v1/profile.json`, {
        headers: this.headers,
      });

      if (response.status !== 200) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const profiles: NightscoutProfile[] = response.data;
      return profiles.length > 0 ? profiles[0] : null;
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      return null;
    }
  }

  async getTreatments(hours: number = 24): Promise<NightscoutTreatment[]> {
    try {
      const now = new Date();
      const fromDate = new Date(now.getTime() - hours * 60 * 60 * 1000);
      
      const response = await axios.get(
        `${this.baseUrl}/api/v1/treatments.json?find[created_at][$gte]=${fromDate.toISOString()}`,
        {
          headers: this.headers,
        }
      );

      if (response.status !== 200) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const treatments: NightscoutTreatment[] = response.data;
      return treatments.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    } catch (error) {
      console.error('Failed to fetch treatments:', error);
      return [];
    }
  }

  async addTreatment(treatment: Omit<NightscoutTreatment, '_id'>): Promise<boolean> {
    try {
      const response = await axios.post(`${this.baseUrl}/api/v1/treatments.json`, treatment, {
        headers: this.headers,
      });

      return response.status === 200;
    } catch (error) {
      console.error('Failed to add treatment:', error);
      return false;
    }
  }

  async addCarbs(carbs: number, notes?: string): Promise<boolean> {
    const treatment = {
      eventType: 'Carb Correction',
      created_at: new Date().toISOString(),
      timestamp: new Date().toISOString(),
      enteredBy: 'GlucifyApp',
      notes: notes || '',
      carbs: carbs,
    };

    return this.addTreatment(treatment);
  }

  async addInsulin(insulin: number, type: 'Bolus' | 'Correction' = 'Bolus', notes?: string): Promise<boolean> {
    const treatment = {
      eventType: type,
      created_at: new Date().toISOString(),
      timestamp: new Date().toISOString(),
      enteredBy: 'GlucifyApp',
      notes: notes || '',
      insulin: insulin,
    };

    return this.addTreatment(treatment);
  }

  async addGlucoseReading(glucose: number, notes?: string): Promise<boolean> {
    const treatment = {
      eventType: 'BG Check',
      created_at: new Date().toISOString(),
      timestamp: new Date().toISOString(),
      enteredBy: 'GlucifyApp',
      notes: notes || '',
      glucose: glucose,
      glucoseType: 'Finger',
    };

    return this.addTreatment(treatment);
  }

  async getServerInfo(): Promise<any> {
    try {
      const response = await axios.get(`${this.baseUrl}/api/v1/status.json`, {
        headers: this.headers,
      });

      if (response.status !== 200) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return response.data;
    } catch (error) {
      console.error('Failed to fetch server info:', error);
      return null;
    }
  }

  isConfigured(): boolean {
    return this.config !== null && this.baseUrl !== '';
  }

  getConfig(): NightscoutConfig | null {
    return this.config;
  }

  async clearConfig(): Promise<void> {
    try {
      await AsyncStorage.removeItem('nightscout_config');
      this.config = null;
      this.baseUrl = '';
      this.headers = {};
    } catch (error) {
      console.error('Failed to clear Nightscout config:', error);
    }
  }
}

export const nightscoutService = new NightscoutService(); 