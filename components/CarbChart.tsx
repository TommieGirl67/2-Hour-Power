import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LineChart, XAxis, YAxis } from 'react-native-svg-charts';
import { Rect, G, Text as SvgText } from 'react-native-svg';
import { Utensils } from 'lucide-react-native';
import ThemedCard from './common/ThemedCard';
import { useTheme } from '../contexts/ThemeContext';

const { width } = Dimensions.get('window');

interface CarbChartProps {
  data: Array<{
    id: string;
    description: string;
    carbs: number;
    timestamp: Date;
  }>;
  timeRange: string;
  style?: any;
}

export const CarbChart: React.FC<CarbChartProps> = ({ 
  data, 
  timeRange, 
  style 
}) => {
  const { colors } = useTheme();

  const filterLast24Hours = () => {
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    return data.filter(meal => new Date(meal.timestamp) >= twentyFourHoursAgo);
  };

  const last24HourMeals = filterLast24Hours();

  // Create hourly data structure for the chart
  const createHourlyData = () => {
    const hourlyData = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      meals: [] as typeof last24HourMeals
    }));

    last24HourMeals.forEach(meal => {
      const mealHour = new Date(meal.timestamp).getHours();
      hourlyData[mealHour].meals.push(meal);
    });

    return hourlyData;
  };

  const hourlyData = createHourlyData();

  // Custom bars component to render individual meal bars
  const CustomMealBars = ({ x, y }: any) => {
    const chartWidth = width - 80; // Account for padding
    const chartHeight = 200;
    const barWidth = chartWidth / 24;
    const maxCarbs = Math.max(...last24HourMeals.map(m => m.carbs), 50); // Minimum scale of 50g

    return (
      <G>
        {hourlyData.map((hourData, hourIndex) => {
          if (hourData.meals.length === 0) return null;

          const xPosition = x(hourIndex);
          const mealBarWidth = barWidth * 0.6; // 60% of available width
          const mealSpacing = mealBarWidth / hourData.meals.length;

          return hourData.meals.map((meal, mealIndex) => {
            const barHeight = (meal.carbs / maxCarbs) * (chartHeight - 40);
            const yPosition = y(0) - barHeight;
            const xOffset = xPosition - (mealBarWidth / 2) + (mealIndex * mealSpacing);

            return (
              <G key={`${meal.id}-${mealIndex}`}>
                <Rect
                  x={xOffset}
                  y={yPosition}
                  width={mealSpacing * 0.8}
                  height={barHeight}
                  fill={colors.gradient[0]}
                  fillOpacity={0.9}
                  rx={2}
                />
                {/* Carb amount label on top of bar */}
                <SvgText
                  x={xOffset + (mealSpacing * 0.4)}
                  y={yPosition - 5}
                  fontSize="10"
                  fill={colors.text}
                  textAnchor="middle"
                  fontWeight="600"
                >
                  {meal.carbs}g
                </SvgText>
              </G>
            );
          });
        })}
      </G>
    );
  };

  if (last24HourMeals.length === 0) {
    return (
      <ThemedCard style={style}>
        <Text style={[styles.title, { color: colors.text }]}>Hourly Carb Intake</Text>
        <View style={[styles.noDataContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.noDataIconContainer, { backgroundColor: colors.gradient[0] + '20' }]}>
            <Utensils size={32} color={colors.gradient[0]} />
          </View>
          <Text style={[styles.noDataTitle, { color: colors.text }]}>No Meals Today</Text>
          <Text style={[styles.noDataText, { color: colors.textSecondary }]}>
            Log your meals to see hourly carb intake patterns. Each meal will appear as a bar at the time you ate it.
          </Text>
        </View>
      </ThemedCard>
    );
  }

  // Calculate stats for last 24 hours
  const totalCarbs = last24HourMeals.reduce((sum, meal) => sum + meal.carbs, 0);
  const averageCarbs = Math.round(totalCarbs / last24HourMeals.length);
  const maxCarbs = Math.max(...last24HourMeals.map(m => m.carbs));
  const totalMeals = last24HourMeals.length;

  // Create dummy data for the LineChart (we'll overlay our custom bars)
  const dummyData = Array.from({ length: 24 }, () => 0);

  return (
    <ThemedCard style={style}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Hourly Carb Intake</Text>
        <View style={[styles.timeIndicator, { backgroundColor: colors.background }]}>
          <Text style={[styles.timeIndicatorText, { color: colors.gradient[0] }]}>Last 24 Hours</Text>
        </View>
      </View>
      
      <View style={styles.chartContainer}>
        {/* Y-axis for carb values */}
        <YAxis
          data={[0, 25, 50, 75, 100]}
          style={styles.yAxis}
          contentInset={{ top: 20, bottom: 20 }}
          svg={{
            fill: colors.textSecondary,
            fontSize: 10,
          }}
          numberOfTicks={5}
          formatLabel={(value) => `${value}g`}
        />
        
        <View style={styles.chartContent}>
          {/* Base LineChart (invisible, just for structure) */}
          <LineChart
            style={styles.chart}
            data={dummyData}
            svg={{ stroke: 'transparent' }}
            contentInset={{ top: 20, bottom: 20, left: 10, right: 10 }}
            yMin={0}
            yMax={100}
          >
            <CustomMealBars />
          </LineChart>
          
          {/* X-axis for hours */}
          <XAxis
            style={styles.xAxis}
            data={Array.from({ length: 24 }, (_, i) => i)}
            formatLabel={(value) => `${value}:00`}
            contentInset={{ left: 10, right: 10 }}
            svg={{
              fill: colors.textSecondary,
              fontSize: 10,
            }}
            numberOfTicks={6}
          />
        </View>
      </View>
      
      <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
        <View style={styles.stat}>
          <Text style={[styles.statValue, { color: colors.gradient[0] }]}>
            {averageCarbs}g
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Avg Meal</Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statValue, { color: colors.gradient[0] }]}>
            {maxCarbs}g
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Highest</Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statValue, { color: colors.gradient[0] }]}>
            {totalMeals}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Meals</Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statValue, { color: colors.gradient[0] }]}>
            {totalCarbs}g
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Carbs</Text>
        </View>
      </View>

      {/* Recent high-carb meals */}
      {last24HourMeals.filter(meal => meal.carbs > 45).length > 0 && (
        <View style={[styles.highCarbSection, { backgroundColor: colors.background }]}>
          <Text style={[styles.highCarbTitle, { color: colors.text }]}>
            High-Carb Meals (45g+)
          </Text>
          <View style={styles.highCarbList}>
            {last24HourMeals
              .filter(meal => meal.carbs > 45)
              .slice(0, 3)
              .map((meal) => {
                const mealTime = new Date(meal.timestamp).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit'
                });
                
                return (
                  <View key={meal.id} style={styles.highCarbItem}>
                    <View style={styles.highCarbItemLeft}>
                      <View style={[styles.mealDot, { backgroundColor: colors.gradient[0] }]} />
                      <View style={styles.mealInfo}>
                        <Text style={[styles.mealDescription, { color: colors.text }]}>
                          {meal.description.length > 30 
                            ? meal.description.substring(0, 30) + '...' 
                            : meal.description}
                        </Text>
                        <Text style={[styles.mealTime, { color: colors.textSecondary }]}>
                          {mealTime}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.mealCarbs, { color: colors.gradient[0] }]}>
                      {meal.carbs}g
                    </Text>
                  </View>
                );
              })}
          </View>
        </View>
      )}
    </ThemedCard>
  );
};

const styles = StyleSheet.create({
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  timeIndicator: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  timeIndicatorText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chartContainer: {
    height: 240,
    flexDirection: 'row',
    marginBottom: 20,
  },
  yAxis: {
    width: 40,
  },
  chartContent: {
    flex: 1,
  },
  chart: {
    height: 200,
  },
  xAxis: {
    height: 40,
    marginTop: 0,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 20,
    borderTopWidth: 1,
    marginBottom: 20,
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 13,
    marginTop: 4,
    fontWeight: '600',
  },
  highCarbSection: {
    borderRadius: 12,
    padding: 16,
  },
  highCarbTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  highCarbList: {
    gap: 12,
  },
  highCarbItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  highCarbItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  mealDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  mealInfo: {
    flex: 1,
  },
  mealDescription: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  mealTime: {
    fontSize: 12,
    fontWeight: '500',
  },
  mealCarbs: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  noDataContainer: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    padding: 24,
  },
  noDataIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  noDataTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  noDataText: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 280,
  },
});