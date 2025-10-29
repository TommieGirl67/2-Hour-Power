import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Image,
  Modal,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
// import { apiClient } from '../../../services/apiClient';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Plug, CheckCircle, User } from 'lucide-react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import { useDiabetesProfile } from '../../../contexts/DiabetesProfileContext';
import { supabase } from '../../../services/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { DexcomService } from '../../../services/DexcomService';
import { useAuth } from '../../../contexts/AuthContext';
// Switch to Dexcom OAuth 2.0 flow per official documentation
WebBrowser.maybeCompleteAuthSession();

const { width } = Dimensions.get('window');

interface IntegrationCardProps {
  name: string;
  logoUri: string;
  description: string;
  onPress?: () => void;
  connected?: boolean;
}

const IntegrationCard: React.FC<IntegrationCardProps> = ({ name, logoUri, description, onPress, connected = false }) => {
  const { colors } = useTheme();  
  const isComingSoon = !onPress;

  return (
    <TouchableOpacity 
      style={[styles.integrationCard, { backgroundColor: '#F5F5F5', opacity: isComingSoon ? 0.6 : 1 }]}
      accessibilityState={{ disabled: isComingSoon }}
      accessibilityHint={isComingSoon ? 'This integration is not yet available' : undefined}
      activeOpacity={0.9}
      onPress={onPress}
      disabled={isComingSoon}
    >
      <View style={styles.integrationContent}>
        <View style={[styles.logoContainer, { backgroundColor: colors.background }]}>
          <Image
            source={{ uri: logoUri }}
            style={styles.logo}
            resizeMode="cover"
          />
        </View>
        
        <View style={styles.integrationInfo}>
          <Text style={[styles.integrationName, { color: colors.text }]}>{name}</Text>
          <Text style={[styles.integrationDescription, { color: colors.textSecondary }]}>
            {description}
          </Text>
          {isComingSoon && (
            <View style={styles.comingSoonBadge}>
              <Text style={styles.comingSoonText}>Coming Soon</Text>
            </View>
          )}
        </View>
        {connected && (
          <View style={styles.connectedIconContainer}>
            <CheckCircle size={22} color="#4CAF50" />
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

// Update DexcomModalProps to accept dexcomConnected
type DexcomModalProps = {
  visible: boolean;
  onClose: () => void;
  onDexcomConnected: () => void;
  onDexcomDisconnected: () => void;
  dexcomConnected: boolean;
};

// --- Dexcom helpers ---
async function loadDexcomStatus() {
  const { user } = useAuth();
  if (!user?.id) return { connected: false };
  const { data, error } = await supabase
    .from('user_diabetes_profiles')
    .select('dexcom_connect')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) return { connected: false };
  return { connected: !!(data as any)?.dexcom_connect };
}

// (Removed standalone disconnectDexcom; merged into handleDisconnect)

function DexcomModal({ visible, onClose, onDexcomConnected, onDexcomDisconnected, dexcomConnected }: DexcomModalProps) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isConnected, setIsConnected] = useState(dexcomConnected);
  const [region, setRegion] = useState<'US' | 'EU'>('US');
  const [request, response, promptAsync] = DexcomService.createAuthRequest(region);

  useEffect(() => {
    const load = async () => {
      if (!user?.id) return;
      const { data, error } = await supabase
        .from('user_diabetes_profiles')
        .select('dexcom_connect')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!error) {
        setIsConnected(!!(data as any)?.dexcom_connect);
      }
    };
    if (visible) load();
  }, [visible]);

  const handleConnect = async () => {
    try {
      
      console.log('handleConnect');
      setLoading(true);
      setError('');
      if (!request) {
        setLoading(false);
        setError('Dexcom auth is initializing. Please try again in a moment.');
        return;
      }
      const result = await promptAsync({
        preferEphemeralSession: true,
        showInRecents: false,
      } as any);
      console.log('result', result);
      if ((result as any)?.type === 'success' && (result as any)?.params?.code) {
        // Use PKCE code_verifier when available
        const codeVerifier = (request as any)?.codeVerifier || (request as any)?._codeVerifier;
        const authResponse = await DexcomService.exchangeCodeForToken((result as any).params.code, codeVerifier);
        const accessToken = authResponse.access_token;
        console.log('accessToken', accessToken);
        try {
          await AsyncStorage.setItem('DEXCOM_ACCESS_TOKEN', accessToken);
        } catch (e) {
          console.warn('Failed to persist DEXCOM_ACCESS_TOKEN:', e);
        }
        
        // Build Dexcom v3 date range with required format YYYY-MM-DDTHH:mm:ss
        const formatDexcomDate = (d: Date) => d.toISOString().slice(0, 19);
        const now = new Date();
        const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const query = new URLSearchParams({
          startDate: formatDexcomDate(oneDayAgo),
          endDate: formatDexcomDate(now)
        }).toString();
        
        const resp = await fetch(
          `https://sandbox-api.dexcom.com/v3/users/self/events?${query}`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${accessToken}`
            }
          }
        );
        
        // Try to parse events JSON; fallback to raw text
        let eventsData: any = null;
        try {
          eventsData = await resp.json();
        } catch {
          eventsData = await resp.text();
        }
        console.log("Current data range (events)", typeof eventsData === 'string' ? eventsData : JSON.stringify(eventsData));

        // Also fetch EGVS to get glucose values
        const egvsResp = await fetch(
          `https://sandbox-api.dexcom.com/v3/users/self/egvs?${query}`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${accessToken}`
            }
          }
        );
        let egvsData: any = null;
        try {
          egvsData = await egvsResp.json();
        } catch {
          egvsData = null;
        }
        const egvsList = Array.isArray(egvsData?.egvs) ? egvsData.egvs : [];
        const latestValue = egvsList.length ? egvsList[egvsList.length - 1]?.value : null;
        if (latestValue != null) {
          console.log('Latest EGVS value', latestValue);
        }

        // Resolve current logged-in user id
        let userId = user?.id;
        if (!userId) {
          const { data: userResp } = await supabase.auth.getUser();
          userId = userResp?.user?.id as string | undefined;
        }
        console.log('resolved userId', userId);
        if (!userId) {
          throw new Error('No user ID available for updating profile');
        }

        const { data: update, error: updateError } = await supabase.from('user_diabetes_profiles').update({
          dexcom_connect: true,
          dexcom_accesstoken: accessToken,
          updated_at: new Date().toISOString(),
        }).eq('user_id', userId).select().single();

        // Removed AsyncStorage persistence per request

        setIsConnected(true);
        onDexcomConnected();
        Alert.alert('Connected', 'Dexcom connected successfully.');
        onClose();
      } else {
        setError('Authentication cancelled');
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to connect to Dexcom');
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      setLoading(true);
      if (user?.id) {
        await supabase
          .from('user_diabetes_profiles')
          .update({ dexcom_connect: false, dexcom_accesstoken: null, updated_at: new Date().toISOString() })
          .eq('user_id', user.id);
      }
      setIsConnected(false);
      onDexcomDisconnected();
      Alert.alert('Disconnected', 'Dexcom connection removed.');
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Failed to disconnect Dexcom');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setError('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.modalCenterContainer}>
        <View style={styles.modalCard}>
          <LinearGradient
            colors={["#ff7e5f", "#feb47b"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.modalHeader}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={styles.modalTitle}>Connect Dexcom</Text>
              {isConnected && <CheckCircle size={20} color="#FFFFFF" />}
            </View>
          </LinearGradient>
          <View style={styles.modalBody}>
            <Text style={{ marginBottom: 12, color: '#444' }}>
              Sign in with your Dexcom account to authorize Glucify to access your CGM data. We use OAuth 2.0 per Dexcom's requirements.
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, justifyContent: 'space-between' }}>
              <Text style={{ color: '#333' }}>Region</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity onPress={() => setRegion('US')} style={[styles.beautifulButton, { paddingVertical: 8, backgroundColor: region === 'US' ? '#ff7e5f' : '#e0e0e0' }]}>
                  <Text style={[styles.beautifulButtonText, { color: region === 'US' ? '#fff' : '#444' }]}>US</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setRegion('EU')} style={[styles.beautifulButton, { paddingVertical: 8, backgroundColor: region === 'EU' ? '#ff7e5f' : '#e0e0e0' }]}>
                  <Text style={[styles.beautifulButtonText, { color: region === 'EU' ? '#fff' : '#444' }]}>EU</Text>
                </TouchableOpacity>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.beautifulButton, loading && { opacity: 0.7 }]}
              onPress={handleConnect}
              disabled={loading}
            >
              <Text style={styles.beautifulButtonText}>{isConnected ? 'Re-connect Dexcom' : 'Connect with Dexcom'}</Text>
            </TouchableOpacity>
            {isConnected && (
              <TouchableOpacity style={styles.disconnectButton} onPress={handleDisconnect}>
                <Text style={styles.disconnectButtonText}>Remove</Text>
              </TouchableOpacity>
            )}
            {loading && <ActivityIndicator style={{ marginTop: 16 }} />}
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
              <Text style={styles.closeButtonText}>CLOSE</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function IntegrationsScreen() {
  const { colors } = useTheme();
  const { refreshProfile } = useDiabetesProfile();
  const [dexcomConnected, setDexcomConnected] = useState(false);
  const [dexcomModalVisible, setDexcomModalVisible] = useState(false);

  const integrations = [
    {
      name: 'Connect Dexcom',
      logoUri: 'https://images.pexels.com/photos/3825581/pexels-photo-3825581.jpeg?auto=compress&cs=tinysrgb&w=48&h=48&dpr=2',
      description: 'Authorize Dexcom via OAuth 2.0 to access CGM data',
      onPress: () => setDexcomModalVisible(true),
    },
  ];

  useEffect(() => {
    (async () => {
      const status = await loadDexcomStatus();
      setDexcomConnected(status.connected);
    })();
  }, []);

  const renderHeader = () => (
    <LinearGradient
      colors={colors.gradient as [string, string, ...string[]]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.header}
    >
      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => router.push('/(tabs)/profile')}
      >
        <ArrowLeft size={24} color="#FFFFFF" />
      </TouchableOpacity>
      
      <Text style={styles.headerTitle}>Integrations</Text>
      
      <View style={styles.headerSpacer} />
    </LinearGradient>
  );

  const renderIntroSection = () => (
    <View style={[styles.introSection, { backgroundColor: colors.surface }]}>
      <View style={styles.introHeader}>
        <View style={[styles.introIconContainer, { backgroundColor: colors.background }]}>
          <Plug size={32} color={colors.gradient[0]} />
        </View>
        <View style={styles.introTextContainer}>
          <Text style={[styles.introTitle, { color: colors.text }]}>Connect Your Devices</Text>
          <Text style={[styles.introSubtitle, { color: colors.textSecondary }]}>
            Seamlessly integrate with your favorite health devices and platforms for a complete diabetes management experience.
          </Text>
        </View>
      </View>
    </View>
  );

  const handleDexcomDisconnected = () => {
    setDexcomConnected(false);
    // Ensure dashboard reflects disconnection immediately
    refreshProfile().catch(() => {});
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {renderHeader()}
      
      <DexcomModal
        visible={dexcomModalVisible}
        onClose={() => setDexcomModalVisible(false)}
        onDexcomConnected={() => {
          setDexcomConnected(true);
          setDexcomModalVisible(false);
          // Ensure dashboard reflects connection immediately
          refreshProfile().catch(() => {});
        }}
        onDexcomDisconnected={handleDexcomDisconnected}
        dexcomConnected={dexcomConnected}
      />
      
      <ScrollView 
        style={[styles.content, { maxWidth: width > 768 ? 768 : '100%', alignSelf: 'center' }]}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {renderIntroSection()}
        
        <View style={styles.integrationsContainer}>
          {/* <Text style={[styles.sectionTitle, { color: colors.text }]}>Connect CGM</Text>
          <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>Nightscout integration</Text>
           */}
          <View style={styles.integrationsGrid}>
            {integrations.map((integration, index) => (
              <IntegrationCard
                key={index}
                name={integration.name}
                logoUri={integration.logoUri}
                description={integration.description}
                onPress={integration.onPress}
                connected={dexcomConnected}
              />
            ))}
          </View>
        </View>
        
        <View style={[styles.footerSection, { backgroundColor: colors.surface }]}>
          <Text style={[styles.footerTitle, { color: colors.text }]}>Request an Integration</Text>
          <Text style={[styles.footerText, { color: colors.textSecondary }]}>
            Don't see your device or platform? Let us know what integrations you'd like to see, and we'll prioritize them in our development roadmap.
          </Text>
          <TouchableOpacity style={styles.requestButton} onPress={() => Alert.alert('Request Integration', 'Tell us what to build next! Email support@glucify.app with your request.')}>
            <LinearGradient
              colors={colors.gradient as [string, string, ...string[]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.requestButtonGradient}
            >
              <Text style={styles.requestButtonText}>Request Integration</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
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
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    paddingBottom: 32,
  },
  introSection: {
    margin: 20,
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  introHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  introIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  introTextContainer: {
    flex: 1,
  },
  introTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  introSubtitle: {
    fontSize: 16,
    lineHeight: 22,
  },
  integrationsContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 24,
  },
  integrationsGrid: {
    gap: 16,
  },
  integrationCard: {
    borderRadius: 16,
    padding: 20,
    opacity: 0.7,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  integrationContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  logoContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  integrationInfo: {
    flex: 1,
  },
  integrationName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  integrationDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  comingSoonBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#757575',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  comingSoonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  footerSection: {
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  footerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  footerText: {
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 24,
  },
  requestButton: {
    borderRadius: 25,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  requestButtonGradient: {
    paddingHorizontal: 32,
    paddingVertical: 16,
  },
  requestButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  modalCenterContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  modalCard: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 20,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 16,
    overflow: 'hidden',
  },
  modalHeader: {
    paddingVertical: 24,
    paddingHorizontal: 16,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  modalBody: {
    padding: 24,
    alignItems: 'stretch',
  },
  inputBeautiful: {
    borderWidth: 0,
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    fontSize: 16,
    color: '#222',
  },
  beautifulButton: {
    backgroundColor: '#ff7e5f',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#ff7e5f',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 2,
  },
  beautifulButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 1,
  },
  closeButton: {
    backgroundColor: '#e0e0e0',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  closeButtonText: {
    color: '#444',
    fontWeight: 'bold',
    fontSize: 15,
    letterSpacing: 1,
  },
  errorText: {
    color: 'red',
    marginTop: 12,
    marginBottom: 8,
    textAlign: 'center',
  },
  dataContainer: {
    marginTop: 24,
    marginBottom: 12,
  },
  dataTitle: {
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
    fontSize: 16,
  },
  glucoseRow: {
    fontSize: 14,
    marginBottom: 2,
    color: '#333',
  },
  glucoseValue: {
    fontWeight: 'bold',
    color: '#ff7e5f',
  },
  connectedIconContainer: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 2,
  },
  disconnectButton: {
    backgroundColor: '#b71c1c',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#b71c1c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  disconnectButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 1,
  },
  webWarning: {
    backgroundColor: '#fff3cd',
    borderColor: '#ffeaa7',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  webWarningText: {
    color: '#856404',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});