import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Switch,
  ScrollView,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedHeader } from '../../../components/common/ThemedHeader';
import ThemedCard from '../../../components/common/ThemedCard';
import { ArrowLeft, Sun, Moon, Bell, Shield, Palette, Globe, Sparkles } from 'lucide-react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { router } from 'expo-router';

const { width } = Dimensions.get('window');

export default function SettingsScreen() {
  const { isDark, themePreference, setThemePreference, toggleTheme, colors } = useTheme();

  const renderThemeSection = () => (
    <View style={[styles.section, { backgroundColor: colors.surface }]}>
      <View style={styles.sectionHeader}>
        <Palette size={24} color={colors.gradient[0]} /> {/* Use theme color */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Appearance</Text>
      </View>
      
      <View style={[styles.settingItem, { borderBottomColor: colors.border }]}>
        <View style={styles.settingLeft}>
          <View style={[styles.settingIconContainer, { backgroundColor: colors.background }]}>
            {isDark ? (
              <Moon size={20} color={colors.gradient[0]} />
            ) : ( // Use theme color
              <Sun size={20} color={colors.gradient[0]} />
            )}
          </View>
          <View style={styles.settingTextContainer}>
            <Text style={[styles.settingTitle, { color: colors.text }]}>
              Theme
            </Text>
            <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
              {themePreference === 'system' ? 'Automatic (match device)' : isDark ? 'Dark' : 'Light'}
            </Text>
          </View>
        </View>
        
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TouchableOpacity onPress={() => setThemePreference('light')} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: themePreference === 'light' ? colors.gradient[0] : colors.background }}>
            <Text style={{ color: themePreference === 'light' ? '#fff' : colors.text }}>Light</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setThemePreference('dark')} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: themePreference === 'dark' ? colors.gradient[0] : colors.background }}>
            <Text style={{ color: themePreference === 'dark' ? '#fff' : colors.text }}>Dark</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setThemePreference('system')} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: themePreference === 'system' ? colors.gradient[0] : colors.background }}>
            <Text style={{ color: themePreference === 'system' ? '#fff' : colors.text }}>Auto</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderNotificationSection = () => (
    <View style={[styles.section, { backgroundColor: colors.surface }]}>
      <View style={styles.sectionHeader}>
        <Bell size={24} color={colors.gradient[0]} /> {/* Use theme color */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Notifications</Text>
      </View>
      
      <TouchableOpacity style={[styles.settingItem, { borderBottomColor: colors.border }]}>
        <View style={styles.settingLeft}>
          <View style={[styles.settingIconContainer, { backgroundColor: colors.background }]}>
            <Bell size={20} color={colors.gradient[0]} />
          </View> {/* Use theme color */}
          <View style={styles.settingTextContainer}>
            <Text style={[styles.settingTitle, { color: colors.text }]}>
              Glucose Alerts
            </Text>
            <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
              High and low glucose notifications
            </Text>
          </View>
        </View>
        
        <Switch
          value={true}
          trackColor={{ 
            false: colors.border, // Use theme color
            true: colors.gradient[0] + '40' 
          }}
          thumbColor={colors.gradient[0]}
          ios_backgroundColor={colors.border}
        />
      </TouchableOpacity>

      <TouchableOpacity style={[styles.settingItem, { borderBottomColor: 'transparent' }]}> 
        <View style={styles.settingLeft}>
          <View style={[styles.settingIconContainer, { backgroundColor: colors.background }]}> 
            <Sparkles size={20} color={colors.gradient[0]} />
          </View> {/* Use theme color */}
          <View style={styles.settingTextContainer}>
            <Text style={[styles.settingTitle, { color: colors.text }]}> 
              Pattern Recognition
            </Text>
            <Text style={[styles.settingDescription, { color: colors.textSecondary }]}> 
              Smart alerts for recurring glucose patterns
            </Text>
          </View>
        </View>
        
        <Switch
          value={true}
          trackColor={{ 
            false: colors.border, // Use theme color
            true: colors.gradient[0] + '40' 
          }}
          thumbColor={colors.gradient[0]}
          ios_backgroundColor={colors.border}
        />
      </TouchableOpacity>
    </View>
  );

  const renderPrivacySection = () => (
    <View style={[styles.section, { backgroundColor: colors.surface }]}>
      <View style={styles.sectionHeader}>
        <Shield size={24} color={colors.gradient[0]} /> {/* Use theme color */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Privacy & Security</Text>
      </View>
      
      <TouchableOpacity style={[styles.settingItem, { borderBottomColor: colors.border }]}>
        <View style={styles.settingLeft}>
          <View style={[styles.settingIconContainer, { backgroundColor: colors.background }]}>
            <Shield size={20} color={colors.gradient[0]} />
          </View> {/* Use theme color */}
          <View style={styles.settingTextContainer}>
            <Text style={[styles.settingTitle, { color: colors.text }]}>
              Biometric Lock
            </Text>
            <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
              Use fingerprint or face ID to unlock app
            </Text>
          </View>
        </View>
        
        <Switch
          value={false}
          trackColor={{ 
            false: colors.border, // Use theme color
            true: colors.gradient[0] + '40' 
          }}
          thumbColor="#FFFFFF"
          ios_backgroundColor={colors.border}
        />
      </TouchableOpacity>
      
      <TouchableOpacity style={[styles.settingItem, { borderBottomColor: 'transparent' }]}>
        <View style={styles.settingLeft}>
          <View style={[styles.settingIconContainer, { backgroundColor: colors.background }]}>
            <Globe size={20} color={colors.gradient[0]} />
          </View> {/* Use theme color */}
          <View style={styles.settingTextContainer}>
            <Text style={[styles.settingTitle, { color: colors.text }]}>
              Data Sharing
            </Text>
            <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
              Control how your health data is shared
            </Text>
          </View>
        </View>
        
        <Switch
          value={true}
          trackColor={{ 
            false: colors.border, // Use theme color
            true: colors.gradient[0] + '40' 
          }}
          thumbColor={colors.gradient[0]}
          ios_backgroundColor={colors.border}
        />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ThemedHeader
        title="Settings"
        leftContent={
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={24} color="#FFFFFF" />
          </TouchableOpacity>
        }
        style={styles.header}
      />
      
      <ScrollView 
        style={[styles.content, { maxWidth: width > 768 ? 768 : '100%', alignSelf: 'center' }]}
        showsVerticalScrollIndicator={false}
      >
        {renderThemeSection()}
        {renderNotificationSection()}
        {renderPrivacySection()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, // Ensure the container takes full height
  },
  header: { // ThemedHeader handles these styles
    // flexDirection, alignItems, paddingHorizontal, paddingTop, paddingBottom, shadowColor, shadowOffset, shadowOpacity, shadowRadius, elevation
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
    textAlign: 'center', // Keep text alignment
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    width: '100%',
    padding: 20,
  },
  section: {
    marginBottom: 20, // Keep margin for layout
    overflow: 'hidden',
    // ThemedCard handles borderRadius, shadow, and background
    // Remove these styles from here as ThemedCard will provide them
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 16,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 16,
  },
  settingIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingTextContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: 14,
    lineHeight: 18,
  },
});