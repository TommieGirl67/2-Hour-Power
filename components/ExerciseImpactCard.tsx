import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import ThemedCard from './common/ThemedCard';
import { LinearGradient } from 'expo-linear-gradient';
import { Activity, Heart, Target, CircleCheck as CheckCircle } from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';

interface ExerciseImpactCardProps {
  postWorkoutAvg: string;
  recoveryTime: string;
  suggestion: string;
}

export const ExerciseImpactCard: React.FC<ExerciseImpactCardProps> = ({
  postWorkoutAvg,
  recoveryTime,
  suggestion,
}) => {
  const { colors } = useTheme();

  return (
    <ThemedCard style={styles.container}>
      <View style={styles.header}>
        <View style={[styles.iconContainer, { backgroundColor: '#00B386' + '20' }]}>
          <Activity size={24} color="#00B386" />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Exercise Impact</Text>
      </View>

      <View style={styles.content}>
        {/* Post-Workout Average */}
        <View style={[styles.metricSection, { backgroundColor: colors.background }]}>
          <View style={styles.metricHeader}>
            <Target size={16} color="#00B386" />
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              Post-workout average
            </Text>
          </View>
          <Text style={[styles.metricValue, { color: '#00B386' }]}>
            {postWorkoutAvg}
          </Text>
        </View>

        {/* Recovery Time */}
        <View style={[styles.metricSection, { backgroundColor: colors.background }]}>
          <View style={styles.metricHeader}>
            <Heart size={16} color="#9B59B6" />
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              Recovery time
            </Text>
          </View>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            {recoveryTime}
          </Text>
        </View>

        {/* Suggestion */}
        <View style={styles.suggestionSection}>
          <LinearGradient
            colors={['#00B386' + '20', '#10B981' + '20']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.suggestionGradient}
          >
            <View style={styles.suggestionHeader}>
              <CheckCircle size={16} color="#00B386" />
              <Text style={[styles.suggestionLabel, { color: '#00B386' }]}>
                Feedback
              </Text>
            </View>
            <Text style={[styles.suggestionText, { color: colors.text }]}>
              {suggestion}
            </Text>
          </LinearGradient>
        </View>
      </View> 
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
    gap: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  content: {
    gap: 12,
  },
  metricSection: {
    borderRadius: 12,
    padding: 16,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  metricLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  metricValue: {
    fontSize: 18,
    fontWeight: 'bold',
    lineHeight: 24,
  },
  suggestionSection: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  suggestionGradient: {
    padding: 16,
  },
  suggestionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  suggestionLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  suggestionText: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
  },
});