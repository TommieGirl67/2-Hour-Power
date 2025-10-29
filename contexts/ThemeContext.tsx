import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance, ColorSchemeName } from 'react-native';

interface ThemeContextType {
  isDark: boolean;
  themePreference: 'light' | 'dark' | 'system';
  setThemePreference: (pref: 'light' | 'dark' | 'system') => Promise<void>;
  toggleTheme: () => void;
  colors: {
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    border: string;
    primary: string;
    gradient: string[];
    success: string;
    warning: string;
    error: string;
    info: string;
  };
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

const lightColors = {
  background: '#FFFFFF',
  surface: '#FFFFFF',
  text: '#1A1A1A',
  textSecondary: '#6C757D',
  border: '#E5E5EA',
  primary: '#0066CC',
  gradient: ['#FF4D4D', '#FF8C00'],
  success: '#00B386',
  warning: '#FF8C00',
  error: '#FF6B6B',
  info: '#007AFF',
};

const darkColors = {
  background: '#1A1A1A',
  surface: '#2A2A2A',
  text: '#FFFFFF',
  textSecondary: '#B0B0B0',
  border: '#404040',
  primary: '#4A9EFF',
  gradient: ['#FF4D4D', '#FF8C00'],
  success: '#00B386',
  warning: '#FF8C00',
  error: '#FF6B6B',
  info: '#007AFF',
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themePreference, setThemePreferenceState] = useState<'light' | 'dark' | 'system'>('light');
  const [systemScheme, setSystemScheme] = useState<ColorSchemeName>(Appearance.getColorScheme());

  useEffect(() => {
    loadThemePreference();
    const listener = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemScheme(colorScheme);
    });
    return () => listener.remove();
  }, []);

  const loadThemePreference = async () => {
    try {
      const savedPref = await AsyncStorage.getItem('themePreference');
      if (savedPref === 'light' || savedPref === 'dark' || savedPref === 'system') {
        setThemePreferenceState(savedPref);
      } else {
        // Migrate legacy key if present
        const legacy = await AsyncStorage.getItem('theme');
        if (legacy) {
          const pref = legacy === 'dark' ? 'dark' : 'light';
          setThemePreference(pref);
        } else {
          setThemePreferenceState('system');
        }
      }
    } catch (error) {
      console.error('Error loading theme preference:', error);
    }
  };

  const setThemePreference = async (pref: 'light' | 'dark' | 'system') => {
    setThemePreferenceState(pref);
    try {
      await AsyncStorage.setItem('themePreference', pref);
    } catch (error) {
      console.error('Error saving theme preference:', error);
    }
  };

  const toggleTheme = async () => {
    // Toggle only between light and dark, keep system if currently system -> switch to dark
    const next = themePreference === 'dark' ? 'light' : 'dark';
    await setThemePreference(next);
  };

  const isDark = themePreference === 'system'
    ? systemScheme === 'dark'
    : themePreference === 'dark';

  const colors = isDark ? darkColors : lightColors;

  return (
    <ThemeContext.Provider value={{ isDark, themePreference, setThemePreference, toggleTheme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
};