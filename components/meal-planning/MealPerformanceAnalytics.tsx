import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Brain } from 'lucide-react-native';
import { useTheme } from '../../contexts/ThemeContext';
import ThemedCard from '../common/ThemedCard';
import { ThemedButton } from '../common/ThemedButton';
import { useHealthData } from '../../contexts/HealthDataContext';
import { learningService } from '../../services/LearningService';
import { PatternsModal } from './PatternsModal';

type MealPerformanceAnalyticsProps = {
  onSeeFullAnalysis?: () => void;
  onChatAboutThis?: () => void;
};

export const MealPerformanceAnalytics: React.FC<MealPerformanceAnalyticsProps> = ({ onSeeFullAnalysis, onChatAboutThis }) => {
  const { colors } = useTheme();
  const { foodLogs } = useHealthData();
  const [insights, setInsights] = React.useState<{ inRange: { name: string; note: string }[]; spiky: { name: string; note: string }[] }>({ inRange: [], spiky: [] });
  const [summary, setSummary] = React.useState<string>('');
  const [showPatterns, setShowPatterns] = React.useState(false);

  React.useEffect(() => {
    (async () => {
      const i = await learningService.getFoodImpactInsights();
      setInsights(i);
      const s = await learningService.getPatternSummary();
      setSummary(s);
    })();
  }, [foodLogs.length]);

  return (
    <ThemedCard style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Meal Performance</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          This week's insights and patterns
        </Text>
      </View>

      {/* Performance Cards (updated copy) */}
      <View style={styles.performanceSection}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Foods and their glucose impact</Text>
        <View style={styles.performanceGrid}>
          <View style={[styles.performanceCard, { backgroundColor: '#F0FDF4' }]}> 
            <Text style={[styles.performanceTitle, { color: '#16A34A' }]}>Foods that kept blood sugar in range</Text>
            <View style={styles.mealsList}>
              {insights.inRange.length === 0 ? (
                <Text style={{ color: '#166534' }}>No learned meals yet</Text>
              ) : (
                insights.inRange.map((item) => (
                  <View key={item.name} style={styles.mealItem}>
                    <Text style={[styles.mealName, { color: '#166534' }]}>• {item.name}</Text>
                    <Text style={[styles.mealResult, { color: '#16A34A' }]}>({item.note})</Text>
                  </View>
                ))
              )}
            </View>
          </View>
          <View style={[styles.performanceCard, { backgroundColor: '#FEF2F2' }]}> 
            <Text style={[styles.performanceTitle, { color: '#DC2626' }]}>Foods that caused spikes</Text>
            <View style={styles.mealsList}>
              {insights.spiky.length === 0 ? (
                <Text style={{ color: '#991B1B' }}>No high-spike meals learned yet</Text>
              ) : (
                insights.spiky.map((item) => (
                  <View key={item.name} style={styles.mealItem}>
                    <Text style={[styles.mealName, { color: '#991B1B' }]}>• {item.name}</Text>
                    <Text style={[styles.mealResult, { color: '#DC2626' }]}>({item.note})</Text>
                  </View>
                ))
              )}
            </View>
          </View>
        </View>
        <View style={styles.performanceActions}>
          <ThemedButton
            title="See Full Analysis"
            variant="outline"
            size="small"
            buttonStyle={styles.performanceButton}
            onPress={() => onSeeFullAnalysis ? onSeeFullAnalysis() : setShowPatterns(true)}
          />
        </View>
      </View>

      {/* Glucify Learned About You */}
      <View style={[styles.patternsSection, { backgroundColor: colors.background }]}>
        <View style={styles.patternsHeader}>
          <Brain size={20} color={colors.gradient[0]} />
          <Text style={[styles.patternsTitle, { color: colors.gradient[0] }]}>Glucify learned about you</Text>
        </View>
        <Text style={{ color: colors.textSecondary, marginBottom: 12 }}>{summary || 'AI will summarize your eating habit patterns as you log meals.'}</Text>
        <View style={styles.patternsActions}>
          <ThemedButton
            title="Explore Patterns"
            variant="outline"
            size="small"
            buttonStyle={{ flex: 1, borderColor: colors.gradient[0] }}
            textStyle={{ color: colors.gradient[0] }}
            onPress={() => setShowPatterns(true)}
          />
          <ThemedButton
            title="Chat About This"
            variant="ghost"
            size="small"
            buttonStyle={styles.patternsButton}
            textStyle={{ color: colors.gradient[0] }}
            onPress={() => onChatAboutThis && onChatAboutThis()}
          />
        </View>
      </View>

      <PatternsModal
        visible={showPatterns}
        onClose={() => setShowPatterns(false)}
      />
    </ThemedCard>
  );
};

const styles = StyleSheet.create({
  container: {
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 22,
  },
  performanceSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
    letterSpacing: 0.5,
  },
  performanceGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  performanceCard: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
  },
  performanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  performanceTitle: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  mealsList: {
    gap: 6,
  },
  mealItem: {
    gap: 2,
  },
  mealName: {
    fontSize: 14,
    fontWeight: '500',
  },
  mealResult: {
    fontSize: 12,
    fontWeight: '500',
  },
  performanceActions: {
    flexDirection: 'row',
    gap: 8,
  },
  performanceButton: {
    flex: 1,
  },
  patternsSection: {
    borderRadius: 12,
    padding: 16,
  },
  patternsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  patternsTitle: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  patternsList: {
    gap: 8,
    marginBottom: 16,
  },
  patternItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  patternLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  patternFood: {
    fontSize: 14,
    fontWeight: '500',
  },
  patternInsight: {
    fontSize: 14,
  },
  patternIcon: {
    fontSize: 16,
  },
  patternsActions: {
    flexDirection: 'row',
    gap: 8,
  },
  patternsButton: {
    flex: 1,
  },
});