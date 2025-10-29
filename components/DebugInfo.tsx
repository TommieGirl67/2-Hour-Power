import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import Constants from 'expo-constants';

export default function DebugInfo() {
  const appConfig = Constants.expoConfig?.extra;

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>🔧 Environment Debug Info</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📱 App Configuration</Text>
        <Text style={styles.item}>App Name: {Constants.expoConfig?.name}</Text>
        <Text style={styles.item}>Version: {Constants.expoConfig?.version}</Text>
        <Text style={styles.item}>Platform: {Constants.platform?.ios ? 'iOS' : 'Android'}</Text>
        <Text style={styles.item}>Is Device: {Constants.isDevice ? 'Yes' : 'No'}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🌐 Backend Configuration</Text>
        <Text style={styles.item}>Backend URL: {process.env.EXPO_PUBLIC_BACKEND_URL || 'Not found'}</Text>
        <Text style={styles.item}>From Config: {appConfig?.backendUrl || 'Not found'}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🗄️ Supabase Configuration</Text>
        <Text style={styles.item}>Supabase URL: {process.env.EXPO_PUBLIC_SUPABASE_URL || 'Not found'}</Text>
        <Text style={styles.item}>Anon Key: {process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ? `${process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY.substring(0, 20)}...` : 'Not found'}</Text>
        <Text style={styles.item}>From Config URL: {appConfig?.supabaseUrl || 'Not found'}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🩺 Dexcom Configuration</Text>
        <Text style={styles.item}>Client ID: {process.env.EXPO_PUBLIC_DEXCOM_CLIENT_ID ? `${process.env.EXPO_PUBLIC_DEXCOM_CLIENT_ID.substring(0, 8)}...` : 'Not found'}</Text>
        <Text style={styles.item}>Client Secret: {process.env.EXPO_PUBLIC_DEXCOM_CLIENT_SECRET ? 'Present' : 'Not found'}</Text>
        <Text style={styles.item}>From Config ID: {appConfig?.dexcomClientId ? `${appConfig.dexcomClientId.substring(0, 8)}...` : 'Not found'}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>⚙️ Raw App Config</Text>
        <Text style={styles.code}>{JSON.stringify(appConfig, null, 2)}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  section: {
    backgroundColor: 'white',
    padding: 16,
    marginBottom: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  item: {
    fontSize: 14,
    marginBottom: 8,
    color: '#666',
  },
  code: {
    fontSize: 12,
    fontFamily: 'monospace',
    backgroundColor: '#f8f9fa',
    padding: 8,
    borderRadius: 4,
    color: '#495057',
  },
});
