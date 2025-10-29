import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNightscout } from '../contexts/NightscoutContext';
import ThemedCard from './common/ThemedCard';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

interface NightscoutGlucoseDisplayProps {
  showTrend?: boolean;
  showStatus?: boolean;
  compact?: boolean;
}

export const NightscoutGlucoseDisplay: React.FC<NightscoutGlucoseDisplayProps> = ({
  showTrend = true,
  showStatus = true,
  compact = false,
}) => {
  const {
    isConfigured,
    isConnected,
    currentGlucose,
    getGlucoseTrend,
    getGlucoseStatus,
    refreshGlucose,
    isLoading,
  } = useNightscout();
  
  // Safety check for functions
  const safeGetGlucoseTrend = getGlucoseTrend || (() => 'stable');
  const safeGetGlucoseStatus = getGlucoseStatus || (() => 'normal');
  
  // Show loading state if context is still loading
  if (isLoading) {
    return (
      <ThemedCard style={[styles.container, styles.compactContainer]}>
        <Text style={styles.noDataText}>Loading...</Text>
      </ThemedCard>
    );
  }

  if (!isConfigured) {
    return ( // This is a special case, not a standard card
      <TouchableOpacity
        style={[styles.container, styles.notConfigured]}
        onPress={() => router.push('/profile/nightscout')}
      >
        <Ionicons name="add-circle-outline" size={24} color="#007AFF" />
        <Text style={styles.notConfiguredText}>Connect Nightscout</Text>
      </TouchableOpacity>
    );
  }

  if (!isConnected) {
    return ( // This is a special case, not a standard card
      <View style={[styles.container, styles.disconnected]}>
        <Ionicons name="wifi-outline" size={24} color="#F44336" />
        <Text style={styles.disconnectedText}>Nightscout Disconnected</Text>
      </View>
    );
  }

  if (!currentGlucose) {
    return ( // This is a special case, not a standard card
      <View style={[styles.container, styles.noData]}>
        <Ionicons name="help-circle-outline" size={24} color="#666" />
        <Text style={styles.noDataText}>No glucose data</Text>
      </View>
    );
  }

  const trend = safeGetGlucoseTrend() || 'stable';
  const status = safeGetGlucoseStatus() || 'normal';
  const glucoseValue = currentGlucose.sgv || 0;
  const timestamp = new Date(currentGlucose.date);

  const getStatusColor = () => {
    switch (status) {
      case 'critical':
        return '#F44336';
      case 'low':
        return '#FF9800';
      case 'high':
        return '#FF5722';
      default:
        return '#4CAF50';
    }
  };

  const getTrendIcon = () => {
    switch (trend) {
      case 'rising':
        return 'trending-up';
      case 'falling':
        return 'trending-down';
      default:
        return 'remove';
    }
  };

  const getTrendColor = () => {
    switch (trend) {
      case 'rising':
        return '#F44336';
      case 'falling':
        return '#4CAF50';
      default:
        return '#666';
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isStale = Date.now() - timestamp.getTime() > 10 * 60 * 1000; // 10 minutes

  return (
    <ThemedCard
      style={[
        styles.container,
        compact ? styles.compactContainer : styles.fullContainer,
        isStale && styles.staleData,
      ]}
      onPress={refreshGlucose} // Keep touchable functionality
      activeOpacity={0.8}
    >
      <View style={styles.header}>
        <View style={styles.sourceInfo}>
          <Ionicons name="pulse" size={16} color="#007AFF" />
          <Text style={styles.sourceText}>Dexcom via Nightscout</Text>
        </View>
        <Text style={styles.timestamp}>{formatTime(timestamp)}</Text>
      </View>

      <View style={styles.glucoseSection}>
        <Text style={[styles.glucoseValue, { color: getStatusColor() }]}>
          {glucoseValue}
        </Text>
        <Text style={styles.glucoseUnit}>mg/dL</Text>
      </View>

      {showTrend && (
        <View style={styles.trendSection}>
          <Ionicons
            name={getTrendIcon() as any}
            size={20}
            color={getTrendColor()}
          />
          <Text style={[styles.trendText, { color: getTrendColor() }]}>
            {trend.charAt(0).toUpperCase() + trend.slice(1)}
          </Text>
        </View>
      )}

      {showStatus && (
        <View style={styles.statusSection}>
          <View
            style={[styles.statusIndicator, { backgroundColor: getStatusColor() }]}
          />
          <Text style={[styles.statusText, { color: getStatusColor() }]}>
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </Text>
        </View>
      )}

      {isStale && (
        <View style={styles.staleWarning}>
          <Ionicons name="warning" size={12} color="#FF9800" />
          <Text style={styles.staleText}>Data may be stale</Text>
        </View>
      )}
    </ThemedCard>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  compactContainer: {
    padding: 12,
  },
  fullContainer: {
    padding: 20,
  },
  notConfigured: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#007AFF',
    borderStyle: 'dashed',
    backgroundColor: '#f8f9ff',
  },
  notConfiguredText: {
    marginTop: 8,
    fontSize: 16,
    fontWeight: '500',
    color: '#007AFF',
  },
  disconnected: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff5f5',
    borderWidth: 1,
    borderColor: '#F44336',
  },
  disconnectedText: {
    marginTop: 8,
    fontSize: 16,
    fontWeight: '500',
    color: '#F44336',
  },
  noData: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
  },
  noDataText: {
    marginTop: 8,
    fontSize: 16,
    fontWeight: '500',
    color: '#666',
  },
  staleData: {
    opacity: 0.7,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sourceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sourceText: {
    marginLeft: 6,
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  timestamp: {
    fontSize: 12,
    color: '#999',
  },
  glucoseSection: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginBottom: 8,
  },
  glucoseValue: {
    fontSize: 48,
    fontWeight: 'bold',
    marginRight: 8,
  },
  glucoseUnit: {
    fontSize: 18,
    color: '#666',
    fontWeight: '500',
  },
  trendSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  trendText: {
    marginLeft: 6,
    fontSize: 16,
    fontWeight: '500',
  },
  statusSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
  },
  staleWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  staleText: {
    marginLeft: 4,
    fontSize: 12,
    color: '#FF9800',
    fontWeight: '500',
  },
});