import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { TrendingUp, TrendingDown, Activity, Utensils, Droplet, Brain, MessageCircle, Target, Plug } from 'lucide-react-native';
import { useHealthData } from '../../contexts/HealthDataContext';
import { useTheme } from '../../contexts/ThemeContext';
import { GlucoseChart } from '../../components/GlucoseChart';
import { CarbChart } from '../../components/CarbChart';
import { StatsCard } from '../../components/StatsCard';
import { RecentLogsList } from '../../components/RecentLogsList';
import { NightscoutGlucoseDisplay } from '../../components/NightscoutGlucoseDisplay';
import { useDiabetesProfile } from '../../contexts/DiabetesProfileContext';
import { WeeklyInsightsCard } from '../../components/WeeklyInsightsCard';
import { ThemedButton } from '../../components/common/ThemedButton';
import { router } from 'expo-router';
import { ThemedHeader } from '../../components/common/ThemedHeader';
import ThemedCard from '../../components/common/ThemedCard';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  const {
    glucoseHistory,
    foodLogs,
    exerciseLogs,
    insulinLogs,
    getDailyStats,
    getWeeklyAverage,
    refresh,
  } = useHealthData();

  const { colors } = useTheme();
  const { profile } = useDiabetesProfile();
  const [timeRange, setTimeRange] = useState('24h');
  const [dexcomLatest, setDexcomLatest] = useState<number | null>(null);
  const [dexcomLoaded, setDexcomLoaded] = useState(false);
  const [dexcomEgvs, setDexcomEgvs] = useState<any[]>([]);
  // Removed AsyncStorage-derived state
  const dailyStats = getDailyStats();
  const weeklyAverage = getWeeklyAverage();
  const [insight, setInsight] = useState<string | null>(null);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);

  // Ensure Nightscout data is fetched when dashboard mounts and when CGM becomes connected
  useEffect(() => {
    refresh().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    (async () => {
      if (!profile?.dexcom_connect) {
        setDexcomLoaded(false);
        setDexcomLatest(null);
        setDexcomEgvs([]);
        return;
      }
      try {
        const token = await AsyncStorage.getItem('DEXCOM_ACCESS_TOKEN');
        if (!token) {
          setDexcomLoaded(true);
          setDexcomLatest(null);
          setDexcomEgvs([]);
          return;
        }
        const env = process.env.EXPO_PUBLIC_DEXCON_ENV === 'development' ? 'sandbox' : 'production';
        const baseUrl = env === 'sandbox' ? 'https://sandbox-api.dexcom.com' : 'https://api.dexcom.com';
        const formatDexcomDate = (d: Date) => d.toISOString().slice(0, 19);
        const hours = timeRange === '24h' ? 24 : timeRange === '3d' ? 72 : timeRange === '7d' ? 168 : 720;
        const now = new Date();
        const start = new Date(now.getTime() - hours * 60 * 60 * 1000);
        const query = new URLSearchParams({ startDate: formatDexcomDate(start), endDate: formatDexcomDate(now) }).toString();
        const resp = await fetch(`${baseUrl}/v3/users/self/egvs?${query}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!resp.ok) {
          setDexcomLoaded(true);
          setDexcomLatest(null);
          setDexcomEgvs([]);
          return;
        }
        const json = await resp.json();
        const egvs = Array.isArray(json?.egvs) ? json.egvs : [];
        console.log("egvs" , egvs);
        setDexcomEgvs(egvs);
        const latest = egvs.length ? egvs[egvs.length - 1]?.value : null;
        setDexcomLatest(typeof latest === 'number' ? latest : null);
        setDexcomLoaded(true);
      } catch {
        setDexcomLoaded(true);
        setDexcomLatest(null);
        setDexcomEgvs([]);
      }
    })();
  }, [profile?.dexcom_connect, timeRange]);

  // Get latest glucose reading
  const latestGlucose = dexcomLoaded && dexcomLatest != null
    ? { value: dexcomLatest, timestamp: new Date().toISOString() }
    : glucoseHistory[glucoseHistory.length - 1];
  const previousGlucose = glucoseHistory[glucoseHistory.length - 2];
  const change = latestGlucose && previousGlucose 
    ? latestGlucose.value - previousGlucose.value 
    : 0;

  const renderTimeRangeSelector = () => (
    <View style={styles.timeRangeContainer}>
      <Text style={[styles.timeRangeTitle, { color: colors.text }]}>Time Range</Text>
      <View style={styles.timeRangeButtons}>
        {['24h', '3d', '7d', '30d'].map((range) => (
          <TouchableOpacity
            key={range}
            style={[
              styles.timeRangeButton,
              { 
                backgroundColor: timeRange === range ? colors.gradient[0] : colors.background,
                borderColor: colors.border 
              }
            ]}
            onPress={() => setTimeRange(range)}
          >
            <Text style={[
              styles.timeRangeButtonText,
              { 
                color: timeRange === range ? '#FFFFFF' : colors.text,
                fontWeight: timeRange === range ? '600' : '500'
              }
            ]}>
              {range}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderGlucoseOverview = () => {
    const fromDexcom = dexcomEgvs.length ? dexcomEgvs : null;
    const latestGlucose = fromDexcom
      ? { value: fromDexcom[fromDexcom.length - 1]?.value, timestamp: fromDexcom[fromDexcom.length - 1]?.displayTime || fromDexcom[fromDexcom.length - 1]?.systemTime }
      : glucoseHistory[glucoseHistory.length - 1];
    const previousGlucose = fromDexcom
      ? (fromDexcom.length > 1 ? { value: fromDexcom[fromDexcom.length - 2]?.value } as any : undefined)
      : glucoseHistory[glucoseHistory.length - 2];
    const change = latestGlucose && previousGlucose 
      ? latestGlucose.value - previousGlucose.value 
      : 0;

    // Dynamic gradient based on glucose level
    const getGlucoseGradient = (value: number) => {
      if (value >= 80 && value <= 180) {
        return ['#10B981', '#0D926E'] as [string, string]; // Green for in range
      } else if (value > 180 && value <= 250) {
        return ['#F59E0B', '#D97706'] as [string, string]; // Yellow/orange for slightly high
      } else {
        return ['#EF4444', '#DC2626'] as [string, string]; // Red for very high or very low
      }
    };

    // Get status text based on glucose level
    const getGlucoseStatus = (value: number) => {
      if (value >= 80 && value <= 180) {
        return 'In Range';
      } else if (value > 180 && value <= 250) {
        return 'Slightly High';
      } else if (value > 250) {
        return 'Very High';
      } else {
        return 'Very Low';
      }
    };

    // Get trend text
    const getTrendText = (change: number) => {
      if (change > 5) return 'Trending Up';
      if (change < -5) return 'Trending Down';
      return 'Stable';
    };

    // Calculate time since last reading
    const getTimeSince = (timestamp: Date | string) => {
      const now = new Date();
      const ts = timestamp ? new Date(timestamp) : null;
      if (!ts || Number.isNaN(ts.getTime())) return '';
      const diffMs = now.getTime() - ts.getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      
      if (diffMins < 1) return 'Just now';
      if (diffMins === 1) return '1 minute ago';
      if (diffMins < 60) return `${diffMins} minutes ago`;
      
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours === 1) return '1 hour ago';
      return `${diffHours} hours ago`;
    };

    return (
      <ThemedCard style={styles.overviewCard}>
        <LinearGradient
          colors={latestGlucose ? getGlucoseGradient(latestGlucose.value) : colors.gradient as [string, string, ...string[]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.overviewGradient}
        >
          <View style={styles.overviewHeader}>
            <Text style={styles.overviewTitle}>Current Glucose</Text>
            <View style={styles.trendContainer}>
              {change > 0 ? (
                <TrendingUp size={20} color="#FFFFFF" />
              ) : (
                <TrendingDown size={20} color="#FFFFFF" />
              )}
              <Text style={styles.trendText}>
                {latestGlucose ? getTrendText(change) : 'No Data'}
              </Text>
            </View>
          </View>
          
          <Text style={styles.glucoseValue}>{latestGlucose?.value || '--'} mg/dL</Text>
          
          {latestGlucose && (
            <View style={styles.statusContainer}>
              <View style={styles.statusPill}>
                <Text style={styles.glucoseStatus}>{getGlucoseStatus(latestGlucose.value)}</Text>
              </View>
            </View>
          )}
          
          {latestGlucose && (
            <Text style={styles.timestamp}>{getTimeSince(latestGlucose.timestamp)}</Text> 
          )}
        </LinearGradient> 
      </ThemedCard>
    );
  };
  
  const renderTodaysSummaryCards = () => (
    <View style={styles.summaryCardsContainer}> 
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Today's Summary</Text>
      
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.summaryCardsContent}
        style={styles.summaryCardsScroll}
      >
        <ThemedCard style={styles.summaryCard}>
          <View style={styles.summaryCardHeader}>
            <View style={[styles.summaryCardIcon, { backgroundColor: '#00B386' + '20' }]}>
              <Target size={20} color="#00B386" />
            </View>
            <Text style={[styles.summaryCardTitle, { color: colors.text }]}>Time in Range</Text>
          </View>
          
          <Text style={[styles.summaryCardValue, { color: '#00B386' }]}>78% TIR</Text>
          
          <View style={styles.summaryCardProgress}>
            <View style={[styles.progressBar, { backgroundColor: colors.background }]}>
              <View style={[styles.progressFill, { backgroundColor: '#00B386', width: '78%' }]} />
            </View>
          </View>
          
          <Text style={[styles.summaryCardSubtitle, { color: colors.textSecondary }]}>
            ↑ 15% better than yesterday
          </Text>
        </ThemedCard>

        <ThemedCard style={styles.summaryCard}>
          <View style={styles.summaryCardHeader}>
            <View style={[styles.summaryCardIcon, { backgroundColor: colors.gradient[0] + '20' }]}>
              <TrendingUp size={20} color={colors.gradient[0]} />
            </View>
            <Text style={[styles.summaryCardTitle, { color: colors.text }]}>Highs & Lows</Text>
          </View>
          
          <Text style={[styles.summaryCardValue, { color: colors.gradient[0] }]}>2 highs, 0 lows</Text>
          
          <View style={styles.summaryCardStats}>
            <Text style={[styles.summaryCardStat, { color: colors.textSecondary }]}>145 mg/dL avg</Text>
            <Text style={[styles.summaryCardStat, { color: '#00B386' }]}>Improving trend</Text>
          </View>
        </ThemedCard>

        <ThemedCard style={styles.summaryCard}>
          <View style={styles.summaryCardHeader}>
            <View style={[styles.summaryCardIcon, { backgroundColor: '#9B59B6' + '20' }]}>
              <Utensils size={20} color="#9B59B6" />
            </View>
            <Text style={[styles.summaryCardTitle, { color: colors.text }]}>Meal Impact</Text>
          </View>
          
          <Text style={[styles.summaryCardValue, { color: '#9B59B6' }]}>Peak: 180 mg/dL</Text>
          
          <View style={styles.summaryCardMealInfo}>
            <Text style={[styles.summaryCardStat, { color: colors.textSecondary }]}>Lunch stayed stable</Text>
            <Text style={[styles.summaryCardSuggestion, { color: colors.gradient[0] }]}>Try similar dinner?</Text>
          </View>
        </ThemedCard>
      </ScrollView>
    </View>
  );

  // Compute simple insights and question suggestions from recent data
  useEffect(() => {
    if (!glucoseHistory || glucoseHistory.length === 0) {
      setInsight(null);
      setSuggestedQuestions([
        'What should I eat to stay in range?',
        'Help with this reading',
      ]);
      return;
    }
    const hours = timeRange === '24h' ? 24 : timeRange === '3d' ? 72 : timeRange === '7d' ? 168 : 720;
    const cutoff = Date.now() - hours * 60 * 60 * 1000;
    const recent = glucoseHistory.filter(e => new Date(e.timestamp).getTime() >= cutoff);
    const highs = recent.filter(e => e.value > 180).length;
    const lows = recent.filter(e => e.value < 70).length;
    const buckets: Record<number, { sum: number; count: number }> = {};
    for (const e of recent) {
      const h = new Date(e.timestamp).getHours();
      buckets[h] = buckets[h] || { sum: 0, count: 0 };
      buckets[h].sum += e.value;
      buckets[h].count += 1;
    }
    let worstHour = -1;
    let worstAvg = -1;
    Object.entries(buckets).forEach(([h, v]) => {
      const avg = v.sum / Math.max(1, v.count);
      if (avg > worstAvg) {
        worstAvg = avg;
        worstHour = Number(h);
      }
    });
    const hourLabel = worstHour >= 0 ? `${(worstHour % 12) || 12} ${worstHour < 12 ? 'AM' : 'PM'}` : 'the day';
    const insightText = highs + lows > 0
      ? `You had ${highs} highs and ${lows} lows in the last ${timeRange}. Average glucose is highest around ${hourLabel}.`
      : `Glucose looks stable in the last ${timeRange}. Average glucose is highest around ${hourLabel}.`;
    setInsight(insightText);
    const qs: string[] = [];
    qs.push('What changes can reduce my highs?');
    if (lows > 0) qs.push('Why am I getting lows and how to prevent them?');
    qs.push('How should I adjust meals to improve time in range?');
    setSuggestedQuestions(qs.slice(0, 3));
  }, [glucoseHistory, timeRange]);

  const renderAIInsightWidget = () => (
    <ThemedCard style={styles.aiInsightWidget}>
      <View style={styles.aiInsightHeader}>
        <View style={[styles.aiInsightIconContainer, { backgroundColor: colors.gradient[0] + '20' }]}>
          <Brain size={20} color={colors.gradient[0]} />
        </View>
        <Text style={[styles.aiInsightTitle, { color: colors.text }]}>Glucify Noticed</Text>
      </View>
      {insight ? (
        <Text style={[styles.aiInsightText, { color: colors.textSecondary }]}>{insight}</Text>
      ) : (
        <Text style={[styles.aiInsightText, { color: colors.textSecondary }]}>No patterns yet. Keep logging to see insights.</Text>
      )}
      <ThemedButton
        title="Ask Glucify About This"
        variant="outline"
        size="small"
        onPress={() => router.push({ pathname: '/(tabs)', params: { message: insight || 'Help me improve my glucose patterns' } })}
        icon={<MessageCircle size={16} color={colors.gradient[0]} />}
        iconPosition="left"
        buttonStyle={styles.aiInsightButton}
      />
    </ThemedCard>
  );

  const renderQuickChatAccess = () => (
    <ThemedCard style={styles.quickChatContainer}>
      <ThemedButton
        title="Ask Glucify"
        variant="primary"
        fullWidth
           onPress={() => router.push('/(tabs)')}
        icon={<MessageCircle size={24} color="#FFFFFF" />}
        iconPosition="left"
        buttonStyle={styles.askGlucifyButton}
      />
      
      <View style={styles.suggestedQuestions}>
        {suggestedQuestions.map((q, idx) => (
          <TouchableOpacity
            key={idx}
            style={[styles.suggestionButton, { backgroundColor: colors.background }]}
            onPress={() => router.push({ pathname: '/(tabs)', params: { message: q } })}
          >
            <Text style={[styles.suggestionText, { color: colors.gradient[0] }]}>
              {`"${q}"`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </ThemedCard>
  );

  const hasDexcomData = !!profile?.dexcom_connect;


  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ThemedHeader
        title="Dashboard"
        leftContent={
          <View style={styles.headerIconContainer}>
            <Activity size={28} color="#FFFFFF" />
          </View>
        }
        style={styles.header}
      />
      {(profile?.dexcom_connect) ? (
      <ScrollView 
        style={[styles.content, { maxWidth: width > 768 ? 768 : '100%', alignSelf: 'center' }]} 
        showsVerticalScrollIndicator={false}
      >
        {renderGlucoseOverview()}

        {/* AsyncStorage-derived card removed per request */}

        <View style={styles.statsSection}>
          <Text style={[styles.statsSectionTitle, { color: colors.text }]}>Today's Overview</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.statsScrollContent}
            style={styles.statsScroll}
          >
            <StatsCard
              title="Avg Glucose"
              value={glucoseHistory.length ? `${Math.round(glucoseHistory.reduce((s, e) => s + e.value, 0) / glucoseHistory.length)} mg/dL` : '--'}
              icon={<Activity size={24} color={colors.gradient[0]} />}
              trend={glucoseHistory.length > 1 && glucoseHistory[glucoseHistory.length - 1].value >= glucoseHistory[0].value ? 'up' : 'down'}
              style={styles.enhancedStatCard}
            />
            <StatsCard
              title="Insulin Doses"
              value={insulinLogs.length.toString()}
              icon={<Droplet size={24} color="#9B59B6" />}
              style={styles.enhancedStatCard}
            />
          </ScrollView>
        </View>

        {renderAIInsightWidget()}

        {renderQuickChatAccess()}

        
        {renderTimeRangeSelector()}

        {/* CGM section: Only display if CGM connected through Nightscout. */}
        
          <GlucoseChart
            key={`glucose-${timeRange}-${dexcomEgvs.length}`}
            data={dexcomEgvs.length ? dexcomEgvs.map(e => ({ value: e.value, timestamp: e.displayTime || e.systemTime })) : glucoseHistory}
            foodLogs={foodLogs}
            insulinLogs={insulinLogs}
            timeRange={timeRange}
            style={styles.chartCard}
          />

        <CarbChart 
          data={foodLogs} 
          timeRange={timeRange}
          style={styles.chartCard}
        />

        <ThemedCard style={styles.patternRecognitionContainer}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Pattern Recognition</Text>
          
          <View style={styles.patternCardsGrid}>
            <WeeklyInsightsCard // This component already uses ThemedCard internally
              bestDay="Tuesday"
              bestDayTIR="85% TIR"
              patternNoted="Higher readings after 8 PM"
              aiRecommendation="Try earlier dinner"
            />
            
          </View>
        </ThemedCard>

      </ScrollView> 
      ) : (
        <ThemedCard style={styles.connectCgmCard}> 
          <View style={styles.cgmHeaderRow}>
            <View style={[styles.cgmIconCircle, { backgroundColor: colors.gradient[0] + '22', borderColor: colors.gradient[0] }]}>
              <Plug size={22} color={colors.gradient[0]} />
            </View>
            <Text style={[styles.cgmTitle, { color: colors.text }]}>Connect your Dexcom</Text>
          </View>
          <Text style={[styles.cgmSubtitle, { color: colors.textSecondary }]}>Connect Dexcom to see glucose data on your dashboard.</Text>
          <View style={styles.cgmButtonsRow}>
            <ThemedButton
              title="Connect with Dexcom"
              variant="primary"
              onPress={() => router.push('/profile/integrations')}
              size="large"
              buttonStyle={{ height: 56 }}
              fullWidth
            />
          </View>
        </ThemedCard>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, // Ensure the container takes full height
  },
  header: { // ThemedHeader will handle most of these styles
    // paddingHorizontal: 20,
    // paddingTop: 20,
    // paddingBottom: 16,
    // borderBottomWidth: 1, // ThemedHeader doesn't have borderBottomWidth by default, can add if needed
    // shadowColor, shadowOffset, shadowOpacity, shadowRadius, elevation are handled by ThemedHeader
  },
  headerIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  timeRangeContainer: { // ThemedCard will handle most of these styles
    marginHorizontal: 20,
    marginBottom: 16,
  },
  content: {
    flex: 1,
    width: '100%',
  },
  overviewCard: { // ThemedCard will handle most of these styles
    margin: 20,
    overflow: 'hidden',
    // borderRadius, shadowColor, shadowOffset, shadowOpacity, shadowRadius, elevation are handled by ThemedCard
  },
  overviewGradient: {
    padding: 24,
  },
  overviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  overviewTitle: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.9,
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  trendText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
    marginLeft: 4,
  },
  glucoseValue: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  statusContainer: {
    alignItems: 'center',
    marginBottom: 8,
  },
  statusPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  glucoseStatus: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
    textAlign: 'center',
  },
  timestamp: {
    fontSize: 12,
    color: '#FFFFFF',
    opacity: 0.8,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  nightscoutSection: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  chartCard: {
    margin: 20,
    marginTop: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  listsContainer: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  aiInsightWidget: {
    marginHorizontal: 20, // Keep margin for layout
    marginBottom: 20, // Keep margin for layout
    // ThemedCard will handle borderRadius, padding, shadow, and background
    // Remove these styles from here as ThemedCard will provide them
  },
  aiInsightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  aiInsightIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiInsightTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  aiInsightText: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 16,
  },
  aiInsightButton: {
    alignSelf: 'flex-start',
  },
  quickChatContainer: {
    marginHorizontal: 20, // Keep margin for layout
    marginBottom: 20, // Keep margin for layout
    // ThemedCard will handle borderRadius, padding, shadow, and background
    // Remove these styles from here as ThemedCard will provide them
  },
  askGlucifyButton: {
    marginBottom: 16,
    height: 56,
  },
  suggestedQuestions: {
    flexDirection: 'row',
    gap: 12,
  },
  suggestionButton: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  suggestionText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  connectCgmCard: {
    margin: 20,
    marginTop: 0,
    padding: 20,
    alignItems: 'stretch',
    gap: 12,
  },
  cgmHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cgmIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  cgmTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  cgmSubtitle: {
    fontSize: 14,
  },
  cgmButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timeRangeTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  timeRangeButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  timeRangeButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  timeRangeButtonText: {
    fontSize: 14,
  },
  statsSection: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  statsSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  statsScroll: {
    marginTop: 0,
  },
  statsScrollContent: {
    paddingRight: 20,
    gap: 16,
  },
  enhancedStatCard: {
    width: width * 0.42,
    minHeight: 120,
  },
  patternRecognitionContainer: { // ThemedCard will handle most of these styles
    marginHorizontal: 20, // Keep margin for layout
    marginBottom: 20, // Keep margin for layout
  },
  patternCardsGrid: {
    gap: 16,
    marginTop: 16,
  },
  summaryCardsContainer: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  summaryCardsScroll: {
    marginTop: 16,
  },
  summaryCardsContent: {
    paddingRight: 20,
    gap: 16,
  },
  summaryCard: { // ThemedCard will handle most of these styles
    width: width * 0.75,
    // borderRadius, padding, shadowColor, shadowOffset, shadowOpacity, shadowRadius, elevation are handled by ThemedCard
  },
  summaryCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  summaryCardIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryCardTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  summaryCardValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  summaryCardProgress: {
    marginBottom: 12,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  summaryCardSubtitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  summaryCardStats: {
    gap: 4,
  },
  summaryCardStat: {
    fontSize: 14,
    fontWeight: '500',
  },
  summaryCardMealInfo: {
    gap: 6,
  },
  summaryCardSuggestion: {
    fontSize: 14,
    fontWeight: '600',
    fontStyle: 'italic',
  },
});