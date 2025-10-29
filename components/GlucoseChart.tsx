import React from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { LineChart } from 'react-native-svg-charts';
import * as shape from 'd3-shape';
import { Activity, Utensils, Droplet } from 'lucide-react-native';
import ThemedCard from './common/ThemedCard';
import { useTheme } from '../contexts/ThemeContext';

const { width } = Dimensions.get('window');

interface GlucoseChartProps {
  data: Array<{
    value: number;
    timestamp: Date;
  }>;
  foodLogs: Array<{
    id: string;
    description: string;
    carbs: number;
    timestamp: Date;
  }>;
  insulinLogs: Array<{
    id: string;
    type: string;
    units: number;
    timestamp: Date;
  }>;
  timeRange: string;
  style?: any;
}

export const GlucoseChart: React.FC<GlucoseChartProps> = ({ 
  data, 
  foodLogs,
  insulinLogs,
  timeRange, 
  style 
}) => {
  const { colors } = useTheme();
  const [selectedPoint, setSelectedPoint] = React.useState<{
    value: number;
    timestamp: Date;
    x: number;
    y: number;
    index: number;
  } | null>(null);

  const filterDataByTimeRange = () => {
    const now = new Date();
    let filterDate: Date;
    
    switch (timeRange) {
      case '24h':
        filterDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        filterDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '3d':
        filterDate = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        filterDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        filterDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }
    
    return data.filter(reading => new Date(reading.timestamp) >= filterDate);
  };

  const chartData = filterDataByTimeRange();
  const values = chartData.map(d => d.value);
  
  // Filter logs for the same time range
  const filterLogsForTimeRange = () => {
    const now = new Date();
    let filterDate: Date;
    
    switch (timeRange) {
      case '24h':
        filterDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '3d':
        filterDate = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
        break;
      case '7d':
        filterDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        filterDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        filterDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }
    
    const filteredFoodLogs = foodLogs.filter(log => new Date(log.timestamp) >= filterDate);
    const filteredInsulinLogs = insulinLogs.filter(log => new Date(log.timestamp) >= filterDate);
    
    return { filteredFoodLogs, filteredInsulinLogs };
  };
  
  const { filteredFoodLogs, filteredInsulinLogs } = filterLogsForTimeRange();

  if (chartData.length === 0) {
    return (
      <ThemedCard style={style}>
        <Text style={[styles.title, { color: colors.text }]}>Glucose Trend</Text>
        <View style={[styles.noDataContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.noDataIconContainer, { backgroundColor: colors.gradient[0] + '20' }]}>
            <Activity size={32} color={colors.gradient[0]} />
          </View>
          <Text style={[styles.noDataTitle, { color: colors.text }]}>No Glucose Data</Text>
          <Text style={[styles.noDataText, { color: colors.textSecondary }]}>
            Log your glucose readings to see trends and patterns here. Connect your Dexcom or add manual readings to get started.
          </Text>
        </View>
      </ThemedCard>
    );
  }
  
  // Calculate chart dimensions and scales for positioning markers
  const chartHeight = 200;
  const chartPadding = 20;
  const yMin = Math.min(...values) - 20;
  const yMax = Math.max(...values) + 20;
  
  // Helper function to calculate marker positions
  const getMarkerPosition = (timestamp: Date) => {
    const timeIndex = chartData.findIndex(point => 
      Math.abs(new Date(point.timestamp).getTime() - timestamp.getTime()) < 30 * 60 * 1000 // Within 30 minutes
    );
    
    if (timeIndex === -1) return null;
    
    const xPosition = (timeIndex / (chartData.length - 1)) * (width - 80) + 40;
    return { x: xPosition, index: timeIndex };
  };
  
  // Handle chart tap
  const handleChartPress = (data: any) => {
    if (data && data.index !== undefined) {
      const point = chartData[data.index];
      if (point) {
        setSelectedPoint({
          value: point.value,
          timestamp: point.timestamp,
          x: data.x || 0,
          y: data.y || 0,
          index: data.index
        });
      }
    }
  };
  
  // Markers component
  const Markers = ({ x, y }: any) => {
    return (
      <View style={StyleSheet.absoluteFill}>
        {/* Food markers */}
        {filteredFoodLogs.map((log, index) => {
          const position = getMarkerPosition(new Date(log.timestamp));
          if (!position) return null;
          
          return (
            <View
              key={`food-${log.id}-${index}`}
              style={[
                styles.marker,
                {
                  left: position.x - 12,
                  top: chartPadding + 10,
                  backgroundColor: colors.gradient[1] + '20',
                  borderColor: colors.gradient[1],
                }
              ]}
            >
              <Utensils size={16} color={colors.gradient[1]} />
            </View>
          );
        })}
        
        {/* Insulin markers */}
        {filteredInsulinLogs.map((log, index) => {
          const position = getMarkerPosition(new Date(log.timestamp));
          if (!position) return null;
          
          return (
            <View
              key={`insulin-${log.id}-${index}`}
              style={[
                styles.marker,
                {
                  left: position.x - 12,
                  top: chartHeight - chartPadding - 30,
                  backgroundColor: '#9B59B6' + '20',
                  borderColor: '#9B59B6',
                }
              ]}
            >
              <Droplet size={16} color="#9B59B6" />
            </View>
          );
        })}
        
        {/* Selected point indicator */}
        {selectedPoint && (
          <View>
            <View
              style={[
                styles.selectedPoint,
                {
                  left: selectedPoint.x - 8,
                  top: selectedPoint.y - 8,
                  backgroundColor: colors.gradient[0],
                }
              ]}
            />
            <View
              style={[
                styles.tooltip,
                {
                  left: selectedPoint.x - 60,
                  top: selectedPoint.y - 60,
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                }
              ]}
            >
              <Text style={[styles.tooltipValue, { color: colors.text }]}>
                {selectedPoint.value} mg/dL
              </Text>
              <Text style={[styles.tooltipTime, { color: colors.textSecondary }]}>
                {new Date(selectedPoint.timestamp).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </Text>
            </View>
          </View>
        )}
      </View>
    );
  };

  const formatXAxisLabel = (index: number) => {
    const reading = chartData[index];
    if (!reading) return '';
    
    const date = new Date(reading.timestamp);
    
    if (timeRange === '24h') {
      return date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } else if (timeRange === '7d') {
      return date.toLocaleDateString('en-US', { 
        weekday: 'short' 
      });
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      });
    }
  };

  return (
    <ThemedCard style={style}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          Glucose Trend - Last {timeRange.toUpperCase()}
        </Text>
        {selectedPoint && (
          <TouchableOpacity 
            style={styles.clearSelection}
            onPress={() => setSelectedPoint(null)}
          >
            {/* <Text style={[styles.clearText, { color: colors.textSecondary }]}>Clear</Text> */}
          </TouchableOpacity>
        )}
      </View>
      
      <View style={styles.rangeIndicators}>
        <View style={[styles.rangeHigh, { backgroundColor: colors.background }]}>
          <Text style={[styles.rangeText, { color: colors.textSecondary }]}>High ({'>'}180)</Text>
        </View>
        <View style={[styles.rangeTarget, { backgroundColor: colors.background }]}>
          <Text style={[styles.rangeText, { color: colors.textSecondary }]}>Target (70-180)</Text>
        </View>
        <View style={[styles.rangeLow, { backgroundColor: colors.background }]}>
          <Text style={[styles.rangeText, { color: colors.textSecondary }]}>Low ({'<'}70)</Text>
        </View>
      </View>
      
      <View style={styles.chartContainer}>
        <TouchableOpacity 
          style={styles.chartTouchable}
          activeOpacity={1}
          onPress={(event) => {
            const { locationX, locationY } = event.nativeEvent;
            // Calculate which data point was tapped
            const dataIndex = Math.round((locationX - 20) / ((width - 80) / (chartData.length - 1)));
            if (dataIndex >= 0 && dataIndex < chartData.length) {
              handleChartPress({
                index: dataIndex,
                x: locationX,
                y: locationY
              });
            }
          }}
        >
        <LineChart
          style={styles.chart}
          data={values}
          curve={shape.curveNatural}
          svg={{
            stroke: colors.gradient[0],
            strokeWidth: 3,
          }}
          contentInset={{ top: 20, bottom: 20, left: 20, right: 20 }}
          yMin={yMin}
          yMax={yMax}
        />
        </TouchableOpacity>
        
        {/* Target range overlay */}
        <View style={styles.targetRangeOverlay}>
          <View style={[
            styles.targetRangeHigh,
            {
              height: ((yMax - 180) / (yMax - yMin)) * (chartHeight - 40),
              backgroundColor: 'rgba(255, 107, 107, 0.1)',
            }
          ]} />
          <View style={[
            styles.targetRangeNormal,
            {
              height: ((180 - 80) / (yMax - yMin)) * (chartHeight - 40),
              backgroundColor: 'rgba(0, 179, 134, 0.15)',
            }
          ]} />
          <View style={[
            styles.targetRangeLow,
            {
              height: ((80 - yMin) / (yMax - yMin)) * (chartHeight - 40),
              backgroundColor: 'rgba(255, 140, 0, 0.1)',
            }
          ]} />
        </View>
        
        {/* Markers overlay */}
        <Markers />
      </View>
      
      <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
        <View style={styles.stat}>
          <Text style={[styles.statValue, { color: colors.gradient[0] }]}>
            {values.length > 0 ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Avg</Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statValue, { color: colors.gradient[0] }]}>
            {values.length > 0 ? Math.max(...values) : 0}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>High</Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statValue, { color: colors.gradient[0] }]}>
            {values.length > 0 ? Math.min(...values) : 0}
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Low</Text>
        </View>
        <View style={styles.stat}>
          <Text style={[styles.statValue, { color: colors.gradient[0] }]}>
            {values.length > 0 
              ? Math.round((values.filter(v => v >= 70 && v <= 180).length / values.length) * 100)
              : 0}%
          </Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>In Range</Text>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  clearSelection: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  clearText: {
    fontSize: 14,
    fontWeight: '500',
  },
  rangeIndicators: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  rangeHigh: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  rangeTarget: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  rangeLow: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  rangeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  chartContainer: {
    height: 200,
    position: 'relative',
    marginBottom: 16,
  },
  chartTouchable: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 2,
  },
  chart: {
    height: 200,
  },
  targetRangeOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'column',
  },
  targetRangeHigh: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  targetRangeNormal: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  targetRangeLow: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 16,
    borderTopWidth: 1,
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 2,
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
  marker: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 3,
  },
  selectedPoint: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    zIndex: 4,
  },
  tooltip: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    padding: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
    zIndex: 5,
    width: 120,
  },
  tooltipValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  tooltipTime: {
    fontSize: 12,
  },
});