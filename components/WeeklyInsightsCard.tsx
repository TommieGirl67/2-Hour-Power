import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import ThemedCard from './common/ThemedCard';
import { LinearGradient } from 'expo-linear-gradient';
import { Calendar, Brain, TrendingUp, Clock } from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';

interface WeeklyInsightsCardProps {
  bestDay: string;
  bestDayTIR: string;
  patternNoted: string;
  aiRecommendation: string;
}

export const WeeklyInsightsCard: React.FC<WeeklyInsightsCardProps> = ({
  bestDay,
  bestDayTIR,
  patternNoted,
  aiRecommendation,
}) => {
  const { colors } = useTheme();

  return (
    <ThemedCard style={styles.container}>
      <View style={styles.header}>
        <View style={[styles.iconContainer, { backgroundColor: colors.gradient[0] + '20' }]}>
          <Calendar size={24} color={colors.gradient[0]} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Weekly Insights</Text>
      </View>

      <View style={styles.content}>
        {/* Best Day Section */}
        <View style={[styles.insightSection, { backgroundColor: colors.background }]}>
          <View style={styles.insightHeader}>
            <TrendingUp size={16} color="#00B386" />
            <Text style={[styles.insightLabel, { color: colors.textSecondary }]}>Best Day</Text>
          </View>
          <Text style={[styles.insightValue, { color: colors.text }]}>
            {bestDay}: {bestDayTIR}
          </Text>
        </View>

        {/* Pattern Section */}
        <View style={[styles.insightSection, { backgroundColor: colors.background }]}>
          <View style={styles.insightHeader}>
            <Clock size={16} color="#FF8C00" />
            <Text style={[styles.insightLabel, { color: colors.textSecondary }]}>Pattern Noted</Text>
          </View>
          <Text style={[styles.insightValue, { color: colors.text }]}>
            {patternNoted}
          </Text>
        </View>

        {/* AI Recommendation */}
        <View style={styles.recommendationSection}>
          <LinearGradient
            colors={[colors.gradient[0] + '20', colors.gradient[1] + '20']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.recommendationGradient}
          >
            <View style={styles.recommendationHeader}>
              <Brain size={16} color={colors.gradient[0]} />
              <Text style={[styles.recommendationLabel, { color: colors.gradient[0] }]}>
                AI Recommendation
              </Text>
            </View>
            <Text style={[styles.recommendationText, { color: colors.text }]}>
              {aiRecommendation}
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
  insightSection: {
    borderRadius: 12,
    padding: 16,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  insightLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  insightValue: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
  },
  recommendationSection: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  recommendationGradient: {
    padding: 16,
  },
  recommendationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  recommendationLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  recommendationText: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
  },
});