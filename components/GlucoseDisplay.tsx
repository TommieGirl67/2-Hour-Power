import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react-native';

interface GlucoseDisplayProps {
  glucose: {
    value: number;
    trend: 'rising' | 'falling' | 'stable';
    timestamp: Date;
  };
}

export const GlucoseDisplay: React.FC<GlucoseDisplayProps> = ({ glucose }) => {
  const getTrendIcon = () => {
    switch (glucose.trend) {
      case 'rising':
        return <TrendingUp size={12} color="#FFFFFF" />;
      case 'falling':
        return <TrendingDown size={12} color="#FFFFFF" />;
      default:
        return <Minus size={12} color="#FFFFFF" />;
    }
  };

  const getStatusColor = () => {
    if (glucose.value < 70) return '#FF6B6B';
    if (glucose.value > 180) return '#FF8C00';
    return '#00B386';
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: getStatusColor() }]}>
      <View style={styles.mainRow}>
        <Text style={styles.value}>{glucose.value}</Text>
        <View style={styles.trendContainer}>
          {getTrendIcon()}
        </View>
      </View>
      
      <Text style={styles.unit}>mg/dL</Text>
      <Text style={styles.time}>{formatTime(glucose.timestamp)}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  value: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  trendContainer: {
    // No margin needed for smaller circle
  },
  unit: {
    fontSize: 8,
    color: '#FFFFFF',
    opacity: 0.9,
    marginTop: 1,
  },
  time: {
    fontSize: 7,
    color: '#FFFFFF',
    opacity: 0.8,
    marginTop: 1,
  },
});