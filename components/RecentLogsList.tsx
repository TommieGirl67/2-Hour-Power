import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Utensils, Activity, Droplet } from 'lucide-react-native';
import ThemedCard from './common/ThemedCard';
import { useTheme } from '../contexts/ThemeContext';

interface RecentLogsListProps {
  title: string;
  data: any[];
  type: 'food' | 'exercise' | 'insulin';
}

export const RecentLogsList: React.FC<RecentLogsListProps> = ({ 
  title, 
  data, 
  type 
}) => {
  const { colors } = useTheme();

  const getIcon = () => {
    switch (type) {
      case 'food':
        return <Utensils size={20} color={colors.gradient[1]} />;
      case 'exercise':
        return <Activity size={20} color="#00B386" />;
      case 'insulin':
        return <Droplet size={20} color="#9B59B6" />;
      default:
        return <Activity size={20} color={colors.gradient[0]} />;
    }
  };

  const formatLogItem = (item: any) => {
    switch (type) {
      case 'food':
        return {
          primary: item.description,
          secondary: `${item.carbs}g carbs • ${new Date(item.timestamp).toLocaleTimeString()}`,
        };
      case 'exercise':
        return {
          primary: item.activityType,
          secondary: `${item.duration} min • ${item.intensity} intensity`,
        };
      case 'insulin':
        return {
          primary: `${item.units} units`,
          secondary: `${item.type} acting • ${new Date(item.timestamp).toLocaleTimeString()}`,
        };
      default:
        return { primary: '', secondary: '' };
    }
  };

  if (data.length === 0) {
    return ( // This is a card, so use ThemedCard
      <View style={[styles.container, { backgroundColor: colors.surface }]}>
        <View style={styles.header}>
          {getIcon()}
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        </View>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No recent {type} logs</Text>
      </View>
    );
  }

  return (
    <ThemedCard style={styles.container}>
      <View style={styles.header}>
        {getIcon()}
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      </View>
      
      {data.map((item, index) => {
        const formatted = formatLogItem(item);
        return (
          <TouchableOpacity 
            key={item.id || index} 
            style={[styles.logItem, { borderBottomColor: colors.border }]}
          >
            <View style={styles.logContent}>
              <Text style={[styles.logPrimary, { color: colors.text }]}>{formatted.primary}</Text>
              <Text style={[styles.logSecondary, { color: colors.textSecondary }]}>{formatted.secondary}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ThemedCard>
  );
};

const styles = StyleSheet.create({
  container: {
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  logItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  logContent: {
    gap: 4,
  },
  logPrimary: {
    fontSize: 16,
    fontWeight: '500',
  },
  logSecondary: {
    fontSize: 14,
  },
  emptyText: {
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 20,
  },
  viewAllButton: {
    marginTop: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
  },
});