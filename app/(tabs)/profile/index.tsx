import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  TextInput,
  Dimensions,
  Switch,
  Image,
  Modal,
  Linking,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { User, Settings, Bell, Shield, FileText, LogOut, CreditCard as Edit3, Save, X, Plug, Pencil, Check, User as UserIcon } from 'lucide-react-native';
import { router } from 'expo-router';
import { useAuth } from '../../../contexts/AuthContext';
import { useHealthData } from '../../../contexts/HealthDataContext';
import { useTheme } from '../../../contexts/ThemeContext';
import { useDiabetesProfile } from '../../../contexts/DiabetesProfileContext';
import { DiabetesProfile } from '../../../services/DiabetesProfileService';
import { ThemedTextInput } from '../../../components/common/ThemedTextInput';
import { ThemedButton } from '../../../components/common/ThemedButton';
import ThemedCard from '../../../components/common/ThemedCard';

const { width } = Dimensions.get('window');

function isValidRatio(value: string): boolean {
  return /^\d+:\d+$/.test(value);
}

function isValidRange(value: string): boolean {
  return /^\d+-\d+$/.test(value);
}

export default function ProfileScreen() {
  const { user, signOut, updateUser } = useAuth();
  const { getUserStats, getDailyStats, exportData, nightscoutProfile } = useHealthData();
  const { colors } = useTheme();
  const { profile, isLoading, updateProfile, createProfile } = useDiabetesProfile();
  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [tempProfile, setTempProfile] = useState<Partial<DiabetesProfile> | null>(null);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [avatarPickerVisible, setAvatarPickerVisible] = useState(false);

  useEffect(() => {
    if (user?.id) {
      setFirstName(user?.user_metadata?.display_name?.split(' ')[0] || '');
      setLastName(user?.user_metadata?.display_name?.split(' ').slice(1).join(' ') || '');
    }
    // Load any locally selected avatar
    (async () => {
      try {
        const stored = await AsyncStorage.getItem('profile_avatar_uri');
        if (stored) setAvatarUri(stored);
      } catch {}
    })();
  }, [user]);

  useEffect(() => {
    if (isEditing) {
      setTempProfile({
        diabetes_type: profile?.diabetes_type || 'type1',
        insulin_to_carb_ratio: profile?.insulin_to_carb_ratio || '',
        correction_factor: profile?.correction_factor || '',
        target_glucose_min: profile?.target_glucose_min || '',
        target_glucose_max: profile?.target_glucose_max || '',
      });
    } else {
      setTempProfile(null);
    }
  }, [isEditing, profile]);

  // Get diabetes type from user_diabetes_profiles
  const getDiabetesTypeDisplay = () => {
    if (profile?.diabetes_type) {
      return profile.diabetes_type === 'type1' ? 'Type 1 Diabetes' : 'Type 2 Diabetes';
    }
    return 'Diabetes Type Not Set';
  };

  const userStats = getUserStats();

  // Helper to get display name from Supabase user
  const supabaseDisplayName = user?.user_metadata?.display_name || user?.user_metadata?.full_name || user?.email || '';

  const handleInputChange = (field: keyof DiabetesProfile, value: string) => {
    if (!tempProfile) return;

    let processedValue: string | number = value;

    const numericFields: (keyof DiabetesProfile)[] = [
        'target_glucose_min',
        'target_glucose_max',
        'insulin_to_carb_ratio',
        'correction_factor',
    ];

    if (numericFields.includes(field)) {
        processedValue = value.replace(/[^0-9]/g, '');
    }
    
    setTempProfile({
      ...tempProfile,
      [field]: processedValue
    });
  };

  const handleSaveProfile = async () => {
    if (!user || !tempProfile) return;

    try {
      const profileData = {
        ...tempProfile,
        timezone: profile?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
        diagnosis_date: profile?.diagnosis_date || new Date().toISOString().split('T')[0], // Default to today if not set
      };

      // If user doesn't have a profile, create one; otherwise update
      if (!profile) {
        await createProfile(profileData as Omit<DiabetesProfile, 'id' | 'created_at' | 'updated_at'>);
      } else {
        await updateProfile(profileData);
      }

      // Update user display name in auth
      const newDisplayName = `${firstName} ${lastName}`.trim();
      if (newDisplayName && newDisplayName !== (user.user_metadata?.display_name || '')) {
        await updateUser({ display_name: newDisplayName });
      }

      Alert.alert('Success', 'Profile updated successfully!');
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating profile:', error);
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert('Error', message);
    }
  };

  const handleCancelEdit = () => {
    setTempProfile(null);
    setIsEditing(false);
  };

  const handleExportData = async () => {
    try {
      const data = await exportData();
      Alert.alert(
        'Data Export',
        'Your health data has been prepared for export. This includes glucose readings, food logs, exercise data, and insulin records.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Share', onPress: () => console.log('Sharing data...') }
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to export data. Please try again.');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
      router.replace('/auth/sign-in');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert('Error', message);
    }
  };

  const DiabetesTypePill: React.FC<{ value: 'type1' | 'type2'; onChange: (type: 'type1' | 'type2') => void; editable: boolean }> = ({ value, onChange, editable }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    {(['type1', 'type2'] as const).map((type) => (
      <TouchableOpacity
        key={type}
        style={{
          backgroundColor: value === type ? '#a18cd1' : '#f3eaff',
          paddingVertical: 6,
          paddingHorizontal: 18,
          borderRadius: 16,
          marginHorizontal: 2,
          shadowColor: value === type ? '#a18cd1' : 'transparent',
          shadowOpacity: value === type ? 0.12 : 0,
          shadowRadius: 6,
          elevation: value === type ? 2 : 0,
        }}
        onPress={() => editable && onChange(type)}
        activeOpacity={editable ? 0.85 : 1}
      >
        <Text style={{ color: value === type ? '#fff' : '#a18cd1', fontWeight: 'bold', fontSize: 15 }}>
          {type === 'type1' ? 'Type 1' : 'Type 2'}
        </Text>
      </TouchableOpacity>
    ))}
  </View>
);

  const renderProfileHeader = () => (
    <LinearGradient
      colors={colors.gradient as [string, string, ...string[]]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.profileHeader, { minHeight: 110, alignItems: 'center', paddingBottom: 18 }]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
        <TouchableOpacity style={[styles.avatarContainer, { marginRight: 16 }]} onPress={() => setAvatarPickerVisible(true)} activeOpacity={0.8}> 
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={{ width: 80, height: 80, borderRadius: 40 }} />
          ) : (
            <UserIcon size={48} color="#FFFFFF" />
          )}
        </TouchableOpacity>
        {isEditing ? (
          <View style={{ flex: 1, zIndex: 10 }} pointerEvents="auto">
            <View style={{ backgroundColor: 'rgba(255,255,255,0.15)', padding: 12, borderRadius: 12 }}>
              {/* <Text style={{ color: '#fff', fontWeight: '700', marginBottom: 8, opacity: 0.9 }}>Edit Profile</Text> */}
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <ThemedTextInput
                    value={firstName}
                    onChangeText={text => setFirstName(text)}
                    placeholder="First Name"
                    autoCapitalize="words"
                    autoComplete="name-given"
                    returnKeyType="next"
                    containerStyle={{ borderRadius: 10, backgroundColor: '#FFFFFF' }}
                    inputStyle={{ paddingVertical: 14, fontSize: 16, color: '#000000' }}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedTextInput
                    value={lastName}
                    onChangeText={text => setLastName(text)}
                    placeholder="Last Name"
                    autoCapitalize="words"
                    autoComplete="name-family"
                    returnKeyType="done"
                    containerStyle={{ borderRadius: 10, backgroundColor: '#FFFFFF' }}
                    inputStyle={{ paddingVertical: 14, fontSize: 16, color: '#000000' }}
                  />
                </View>
              </View>
              {/* <Text style={{ color: '#fff', marginTop: 10, marginBottom: 6, opacity: 0.9, fontWeight: '600' }}>Diabetes Type</Text> */}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
                <View style={{ flexDirection: 'column', gap: 8 }}>
                  <TouchableOpacity
                    style={{
                      backgroundColor: tempProfile?.diabetes_type === 'type1' ? '#a18cd1' : '#f3eaff',
                      paddingVertical: 6,
                      paddingHorizontal: 14,
                      borderRadius: 16,
                      shadowColor: '#000',
                      shadowOpacity: tempProfile?.diabetes_type === 'type1' ? 0.12 : 0,
                      shadowRadius: 6,
                    }}
                    onPress={() => {
                      if (tempProfile) {
                        handleInputChange('diabetes_type', 'type1');
                      }
                    }}
                  >
                    <Text style={{ color: tempProfile?.diabetes_type === 'type1' ? '#fff' : '#a18cd1', fontSize: 13, fontWeight: '700' }}>
                      Type 1
                    </Text>
                  </TouchableOpacity>
                  <View style={{
                    backgroundColor: tempProfile?.diabetes_type === 'type2' ? '#a18cd1' : '#f3eaff',
                    paddingVertical: 6,
                    paddingHorizontal: 14,
                    borderRadius: 16,
                    opacity: 0.6,
                  }}>
                    <Text style={{ color: tempProfile?.diabetes_type === 'type2' ? '#fff' : '#a18cd1', fontSize: 13, fontWeight: '700' }}>Type 2 (Coming Soon)</Text>
                  </View>
                  {/* <View style={{ backgroundColor: 'rgba(255,255,255,0.25)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, alignSelf: 'center' }}>
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Coming Soon</Text>
                  </View> */}
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <ThemedButton
                    title=""
                    variant="primary"
                    size="small"
                    onPress={handleSaveProfile}
                    icon={<Check size={16} color="#fff" />}
                    buttonStyle={{ width: 36, height: 36, paddingHorizontal: 0, paddingVertical: 0 }}
                  />
                  <ThemedButton
                    title=""
                    variant="outline"
                    size="small"
                    onPress={handleCancelEdit}
                    icon={<X size={16} color={colors.gradient[0]} />}
                    buttonStyle={{ width: 36, height: 36, paddingHorizontal: 0, paddingVertical: 0 }}
                  />
                </View>
              </View>
            </View>
          </View>
        ) : (
          <View style={{ flex: 1, flexDirection: 'column', justifyContent: 'center', gap: 2 }}>
            <Text style={{ color: colors.text, fontWeight: 'bold', fontSize: 22, marginRight: 12 }} numberOfLines={1}>
              {supabaseDisplayName}
            </Text>
            <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600', marginTop: 2, opacity: 0.85 }}>
              {getDiabetesTypeDisplay()}
            </Text>
            {!isEditing && (
              <View
                pointerEvents="box-none"
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 0,
                }}
              >
                <ThemedButton
                  title=""
                  variant="primary"
                  size="small"
                  icon={<Pencil size={20} color="#fff" />}
                  buttonStyle={{ width: 36, height: 36, borderRadius: 18, paddingHorizontal: 0, paddingVertical: 0 }}
                  onPress={() => setIsEditing(true)}
                />
              </View>
            )}
          </View>
        )}
      </View>
    </LinearGradient>
  );

  const renderStatsOverview = () => (
    <ThemedCard style={styles.statsContainer}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Health Overview</Text>
      
      <View style={styles.statsGrid}>
        <View style={[styles.statItem, { backgroundColor: colors.background }]}>
          <Text style={[styles.statValue, { color: colors.gradient[0] }]}>{getUserStats().averageGlucose}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Avg Glucose (7d)</Text>
        </View>
        <View style={[styles.statItem, { backgroundColor: colors.background }]}>
          <Text style={[styles.statValue, { color: colors.gradient[0] }]}>{getDailyStats().timeInRange}%</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Time In Range (today)</Text>
        </View>
        <View style={[styles.statItem, { backgroundColor: colors.background }]}>
          <Text style={[styles.statValue, { color: colors.gradient[0] }]}>{getUserStats().totalGlucoseReadings}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Readings (24h)</Text>
        </View>
        <View style={[styles.statItem, { backgroundColor: colors.background }]}>
          <Text style={[styles.statValue, { color: colors.gradient[0] }]}>{getDailyStats().mealsCount}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Meals Logged (today)</Text>
        </View>
      </View> 
    </ThemedCard>
  );

  const renderSettings = () => {
    if (isLoading) {
      return (
        <ThemedCard style={styles.settingsContainer}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Loading...</Text>
        </ThemedCard>
      );
    }

    return (
      <ThemedCard style={styles.settingsContainer}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Diabetes Settings</Text>
        
        {isEditing ? (
          <View style={styles.editableSettings}>
            <View style={styles.settingItem}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>Insulin-to-Carb Ratio</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: colors.text, marginRight: 4 }}>1:</Text>
                <View style={{ flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12 }}>
                  <TextInput
                    value={tempProfile?.insulin_to_carb_ratio || ''}
                    onChangeText={(text) => handleInputChange('insulin_to_carb_ratio', text)}
                    placeholder="12"
                    keyboardType="numeric"
                    placeholderTextColor={colors.textSecondary}
                    style={{ paddingHorizontal: 12, paddingVertical: 8, fontSize: 14, color: colors.text }}
                  />
                </View>
              </View>
            </View>
            
            <View style={styles.settingItem}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>Correction Factor</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: colors.text, marginRight: 4 }}>1:</Text>
                <View style={{ flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12 }}>
                  <TextInput
                    value={tempProfile?.correction_factor || ''}
                    onChangeText={(text) => handleInputChange('correction_factor', text)}
                    placeholder="50"
                    keyboardType="numeric"
                    placeholderTextColor={colors.textSecondary}
                    style={{ paddingHorizontal: 12, paddingVertical: 8, fontSize: 14, color: colors.text }}
                  />
                </View>
              </View>
            </View>
            
            <View style={styles.settingItem}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>Target Range (mg/dL)</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12 }}>
                  <TextInput
                    value={tempProfile?.target_glucose_min || ''}
                    onChangeText={(text) => handleInputChange('target_glucose_min', text)}
                    placeholder="80"
                    keyboardType="numeric"
                    placeholderTextColor={colors.textSecondary}
                    style={{ paddingHorizontal: 12, paddingVertical: 8, fontSize: 14, color: colors.text }}
                  />
                </View>
                <Text style={{ alignSelf: 'center', color: colors.text }}>-</Text>
                <View style={{ flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12 }}>
                  <TextInput
                    value={tempProfile?.target_glucose_max || ''}
                    onChangeText={(text) => handleInputChange('target_glucose_max', text)}
                    placeholder="180"
                    keyboardType="numeric"
                    placeholderTextColor={colors.textSecondary}
                    style={{ paddingHorizontal: 12, paddingVertical: 8, fontSize: 14, color: colors.text }}
                  />
                </View>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.settingsList}>
            <View style={styles.settingRow}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>Insulin-to-Carb Ratio</Text>
              <Text style={[styles.settingValue, { color: colors.gradient[0] }]}>
                1:{profile?.insulin_to_carb_ratio || '--'}
              </Text>
            </View>
            
            <View style={styles.settingRow}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>Correction Factor</Text>
              <Text style={[styles.settingValue, { color: colors.gradient[0] }]}> 
                1:{profile?.correction_factor || (nightscoutProfile?.store?.Default?.sens?.[0]?.value ?? '--')}
              </Text>
            </View>
            
            <View style={styles.settingRow}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>Target Range</Text>
              <Text style={[styles.settingValue, { color: colors.gradient[0] }]}> 
                {(profile?.target_glucose_min || nightscoutProfile?.store?.Default?.target_low?.[0]?.value || '--')} - {(profile?.target_glucose_max || nightscoutProfile?.store?.Default?.target_high?.[0]?.value || '--')} mg/dL
              </Text>
            </View>
          </View>
        )}
      </ThemedCard>
    );
  };
  
  const renderMenuItems = () => (
    <ThemedCard style={styles.menuContainer}>
      <TouchableOpacity 
        style={[styles.menuItem, { borderBottomColor: colors.border }]}
        onPress={() => router.push('/profile/integrations')}
      >
        <Plug size={24} color={colors.gradient[0]} />
        <Text style={[styles.menuText, { color: colors.text }]}>Integrations</Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={[styles.menuItem, { borderBottomColor: colors.border }]} onPress={() => router.push('/profile/notifications')}>
        <Bell size={24} color={colors.gradient[0]} />
        <Text style={[styles.menuText, { color: colors.text }]}>Notifications</Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={[styles.menuItem, { borderBottomColor: colors.border }]} onPress={() => Linking.openURL('https://glucify.com')}> 
        <Shield size={24} color={colors.gradient[0]} />
        <Text style={[styles.menuText, { color: colors.text }]}>Privacy & Security</Text>
      </TouchableOpacity>
      
      {/* <TouchableOpacity style={[styles.menuItem, { borderBottomColor: colors.border }]} onPress={handleExportData}>
        <FileText size={24} color={colors.gradient[0]} />
        <Text style={[styles.menuText, { color: colors.text }]}>Export Health Data</Text>
      </TouchableOpacity> */}
      
      <TouchableOpacity 
        style={[styles.menuItem, { borderBottomColor: colors.border }]}
        onPress={() => router.push('/(tabs)/profile/settings')}
      >
        <Settings size={24} color={colors.gradient[0]} />
        <Text style={[styles.menuText, { color: colors.text }]}>Settings</Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={[styles.menuItem, styles.logoutItem]} onPress={handleLogout}>
        <LogOut size={24} color="#FF6B6B" />
        <Text style={[styles.menuText, styles.logoutText]}>Sign Out</Text>
      </TouchableOpacity> 
    </ThemedCard>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {renderProfileHeader()}
      
      <ScrollView 
        style={[styles.content, { maxWidth: width > 768 ? 768 : '100%', alignSelf: 'center' }]} 
        showsVerticalScrollIndicator={false}
      >
        {renderStatsOverview()}
        {renderSettings()}
        {renderMenuItems()}
      </ScrollView>

      {/* Avatar Picker Modal */}
      <Modal visible={avatarPickerVisible} transparent animationType="fade" onRequestClose={() => setAvatarPickerVisible(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: '85%', maxWidth: 420, backgroundColor: '#fff', borderRadius: 16, padding: 16 }}>
            <Text style={{ fontWeight: '700', fontSize: 16, marginBottom: 12 }}>Select Profile Picture</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
              {[
                require('../../../assets/images/noBgBlack.png'),
                require('../../../assets/images/noBgWhite.png'),
              ].map((src, idx) => (
                <TouchableOpacity key={idx} onPress={async () => {
                  const uri = Image.resolveAssetSource(src).uri;
                  setAvatarUri(uri);
                  try { await AsyncStorage.setItem('profile_avatar_uri', uri); } catch {}
                  setAvatarPickerVisible(false);
                }}>
                  <Image source={src as any} style={{ width: 72, height: 72, borderRadius: 36 }} />
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12 }}>
              <TouchableOpacity onPress={() => setAvatarPickerVisible(false)}>
                <Text style={{ color: '#666', fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={async () => { setAvatarUri(null); try { await AsyncStorage.removeItem('profile_avatar_uri'); } catch {}; setAvatarPickerVisible(false); }}>
                <Text style={{ color: '#FF6B6B', fontWeight: '700' }}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  profileHeader: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.8,
    marginBottom: 4,
  },
  diabetes_type: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.7,
  },
  editButton: {
    padding: 8,
  },
  cancelButton: {
    padding: 8,
    marginLeft: 8,
  },
  editingContainer: {
    gap: 8,
  },
  editInput: {
    borderBottomWidth: 1,
    fontSize: 18,
    color: '#FFFFFF',
    paddingVertical: 4,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    width: '100%',
  },
  statsContainer: {
    margin: 20, // Keep margin for layout
    // ThemedCard handles borderRadius, padding, shadow, and background
    // Remove these styles from here as ThemedCard will provide them
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  statItem: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center', // Keep alignment
    padding: 16, // Keep padding
    // ThemedCard handles borderRadius, shadow, and background
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  settingsContainer: {
    marginHorizontal: 20, // Keep margin for layout
    marginBottom: 20, // Keep margin for layout
    // ThemedCard handles borderRadius, padding, shadow, and background
    // Remove these styles from here as ThemedCard will provide them
  },
  editableSettings: {
    gap: 16,
  },
  settingItem: {
    gap: 8,
  },
  settingsList: {
    gap: 16,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  settingValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  menuContainer: {
    marginHorizontal: 20, // Keep margin for layout
    marginBottom: 32, // Keep margin for layout
    overflow: 'hidden',
    // ThemedCard handles borderRadius, shadow, and background
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    gap: 16,
  },
  menuText: {
    fontSize: 16,
    fontWeight: '500',
  },
  logoutItem: {
    borderBottomWidth: 0,
  },
  logoutText: {
    color: '#FF6B6B',
  },
  typeButton: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  button: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});