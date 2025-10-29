import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { 
  Smartphone, 
  Bluetooth, 
  Wifi, 
  CheckCircle,
  ArrowRight,
  Zap,
  Heart,
  Activity
} from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';
import { ThemedButton } from '../components/common/ThemedButton';
import ThemedCard from '../components/common/ThemedCard';
import { router } from 'expo-router';

interface Device {
  id: string;
  name: string;
  type: 'cgm' | 'glucose-meter' | 'insulin-pump';
  connectionType: 'bluetooth' | 'wifi' | 'usb';
  description: string;
  isConnected: boolean;
}

const availableDevices: Device[] = [
  {
    id: 'dexcom-g6',
    name: 'Dexcom G6',
    type: 'cgm',
    connectionType: 'bluetooth',
    description: 'Continuous Glucose Monitor',
    isConnected: false,
  },
  {
    id: 'freestyle-libre',
    name: 'FreeStyle Libre',
    type: 'cgm',
    connectionType: 'bluetooth',
    description: 'Flash Glucose Monitoring System',
    isConnected: false,
  },
  {
    id: 'medtronic-670g',
    name: 'Medtronic 670G',
    type: 'insulin-pump',
    connectionType: 'bluetooth',
    description: 'Insulin Pump with CGM',
    isConnected: false,
  },
  {
    id: 'one-touch-verio',
    name: 'OneTouch Verio',
    type: 'glucose-meter',
    connectionType: 'bluetooth',
    description: 'Blood Glucose Meter',
    isConnected: false,
  },
];

export default function DeviceConnectionScreen() {
  const { colors } = useTheme();
  const [devices, setDevices] = useState<Device[]>(availableDevices);
  const [isScanning, setIsScanning] = useState(false);
  const [connectedDevices, setConnectedDevices] = useState<string[]>([]);

  const handleConnectDevice = async (deviceId: string) => {
    try {
      setIsScanning(true);
      
      // Simulate device connection
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setConnectedDevices(prev => [...prev, deviceId]);
      setDevices(prev => 
        prev.map(device => 
          device.id === deviceId 
            ? { ...device, isConnected: true }
            : device
        )
      );
      
      Alert.alert(
        'Device Connected!',
        'Your device has been successfully connected to Glucify.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Connection Failed', 'Please try again or check your device settings.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleDisconnectDevice = (deviceId: string) => {
    setConnectedDevices(prev => prev.filter(id => id !== deviceId));
    setDevices(prev => 
      prev.map(device => 
        device.id === deviceId 
          ? { ...device, isConnected: false }
          : device
      )
    );
  };

  const handleSkipConnection = () => {
    Alert.alert(
      'Skip Device Connection',
      'You can always connect your devices later in the settings. Let\'s get you started with Glucify!',
      [{ text: 'OK', onPress: () => router.replace('/(tabs)/dashboard') }]
    );
  };

  const handleFinishSetup = () => {
    if (connectedDevices.length === 0) {
      Alert.alert(
        'No Devices Connected',
        'You haven\'t connected any devices yet. You can still use Glucify with manual data entry.',
        [{ text: 'Continue', onPress: () => router.replace('/(tabs)/dashboard') }]
      );
    } else {
      Alert.alert(
        'Setup Complete!',
        `You've successfully connected ${connectedDevices.length} device(s). Welcome to Glucify!`,
        [{ text: 'Get Started', onPress: () => router.replace('/(tabs)/dashboard') }]
      );
    }
  };

  const getDeviceIcon = (type: string) => {
    switch (type) {
      case 'cgm':
        return <Activity size={24} color={colors.gradient[0]} />;
      case 'glucose-meter':
        return <Heart size={24} color={colors.gradient[0]} />;
      case 'insulin-pump':
        return <Zap size={24} color={colors.gradient[0]} />;
      default:
        return <Smartphone size={24} color={colors.gradient[0]} />;
    }
  };

  const getConnectionIcon = (type: string) => {
    switch (type) {
      case 'bluetooth':
        return <Bluetooth size={16} color={colors.textSecondary} />;
      case 'wifi':
        return <Wifi size={16} color={colors.textSecondary} />;
      default:
        return <Smartphone size={16} color={colors.textSecondary} />;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={colors.gradient as [string, string, ...string[]]}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Connect Your Devices</Text>
        <Text style={styles.headerSubtitle}>
          Connect your glucose monitors and CGM devices for seamless data sync
        </Text>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Connection Status */}
        <ThemedCard style={styles.section}>
          <View style={styles.statusHeader}>
            <Smartphone size={24} color={colors.gradient[0]} />
            <Text style={[styles.statusTitle, { color: colors.text }]}>
              Connection Status
            </Text>
          </View>
          
          <Text style={[styles.statusDescription, { color: colors.textSecondary }]}>
            {connectedDevices.length > 0 
              ? `Connected to ${connectedDevices.length} device(s)`
              : 'No devices connected yet'
            }
          </Text>
        </ThemedCard>

        {/* Available Devices */}
        <ThemedCard style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 16 }]}>
            Available Devices
          </Text>

          {devices.map((device) => (
            <View key={device.id} style={styles.deviceCard}>
              <View style={styles.deviceHeader}>
                <View style={styles.deviceIcon}>
                  {getDeviceIcon(device.type)}
                </View>
                <View style={styles.deviceInfo}>
                  <Text style={[styles.deviceName, { color: colors.text }]}>
                    {device.name}
                  </Text>
                  <Text style={[styles.deviceDescription, { color: colors.textSecondary }]}>
                    {device.description}
                  </Text>
                  <View style={styles.connectionInfo}>
                    {getConnectionIcon(device.connectionType)}
                    <Text style={[styles.connectionText, { color: colors.textSecondary }]}>
                      {device.connectionType.charAt(0).toUpperCase() + device.connectionType.slice(1)}
                    </Text>
                  </View>
                </View>
                {device.isConnected && (
                  <CheckCircle size={24} color="#10B981" />
                )}
              </View>

              {!device.isConnected ? (
                <ThemedButton
                  title="Connect Device"
                  variant="outline"
                  fullWidth
                  onPress={() => handleConnectDevice(device.id)}
                  disabled={isScanning}
                  buttonStyle={styles.connectButton}
                />
              ) : (
                <ThemedButton
                  title="Disconnect"
                  variant="secondary"
                  fullWidth
                  onPress={() => handleDisconnectDevice(device.id)}
                  buttonStyle={styles.disconnectButton}
                />
              )}
            </View>
          ))}
        </ThemedCard>

        {/* Manual Data Entry */}
        <ThemedCard style={styles.section}>
          <View style={styles.manualHeader}>
            <Heart size={24} color={colors.gradient[0]} />
            <Text style={[styles.manualTitle, { color: colors.text }]}>
              Manual Data Entry
            </Text>
          </View>
          
          <Text style={[styles.manualDescription, { color: colors.textSecondary }]}>
            Don't have a compatible device? You can manually enter your glucose readings and other health data.
          </Text>

          <ThemedButton
            title="Enter Data Manually"
            variant="outline"
            fullWidth
            onPress={() => router.push('/(tabs)/dashboard')}
            buttonStyle={styles.manualButton}
          />
        </ThemedCard>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.footer}>
        <ThemedButton
          title="Finish Setup"
          variant="primary"
          fullWidth
          onPress={handleFinishSetup}
          icon={<ArrowRight size={20} color="#FFFFFF" />}
          iconPosition="right"
          buttonStyle={styles.finishButton}
        />
        
        <TouchableOpacity
          style={styles.skipContainer}
          onPress={handleSkipConnection}
        >
          <Text style={[styles.skipText, { color: colors.textSecondary }]}>
            Skip for now
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 22,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  section: {
    marginBottom: 20,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  statusDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  deviceCard: {
    marginBottom: 16,
  },
  deviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  deviceIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  deviceDescription: {
    fontSize: 14,
    marginBottom: 4,
  },
  connectionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  connectionText: {
    fontSize: 12,
    marginLeft: 4,
  },
  connectButton: {
    height: 44,
  },
  disconnectButton: {
    height: 44,
  },
  manualHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  manualTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  manualDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  manualButton: {
    height: 44,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 20,
  },
  finishButton: {
    height: 56,
    marginBottom: 16,
  },
  skipContainer: {
    alignItems: 'center',
  },
  skipText: {
    fontSize: 16,
    fontWeight: '500',
  },
}); 