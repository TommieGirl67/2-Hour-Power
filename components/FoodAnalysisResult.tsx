import React from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView, 
  TextInput 
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { X, CircleAlert as AlertCircle } from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';

interface FoodAnalysisResultProps {
  result: {
    foods: Array<{
      name: string;
      carbs: number;
      confidence: number;
    }>;
    totalCarbs: number;
    overallConfidence: number;
    suggestions: string[];
  };
  onClose: () => void;
  editable?: boolean;
  initialUnits?: number | null;
  onSave?: (updated: { totalCarbs: number; units: number | null; foods: Array<{ name: string; carbs: number; confidence: number }> }) => void;
}

export const FoodAnalysisResult: React.FC<FoodAnalysisResultProps> = ({
  result,
  onClose,
  editable = false,
  initialUnits = null,
  onSave,
}) => {
  const { colors } = useTheme();
  const [editableFoods, setEditableFoods] = React.useState(result.foods);
  const [tempCarbs, setTempCarbs] = React.useState<string>(String(result.totalCarbs));
  const [tempUnits, setTempUnits] = React.useState<string>(initialUnits !== null && initialUnits !== undefined ? String(initialUnits) : '');

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.9) return '#00B386';
    if (confidence >= 0.7) return '#FF8C00';
    return '#FF6B6B';
  };

  const getConfidenceText = (confidence: number) => {
    if (confidence >= 0.9) return 'High';
    if (confidence >= 0.7) return 'Medium';
    return 'Low';
  };

  React.useEffect(() => {
    // Keep editable foods in sync if result changes
    setEditableFoods(result.foods);
    setTempCarbs(String(result.totalCarbs));
  }, [result.foods, result.totalCarbs]);

  const handleFoodCarbsChange = (index: number, text: string) => {
    const numeric = parseFloat(text.replace(/[^0-9.]/g, ''));
    const nextFoods = editableFoods.map((f, i) => i === index ? { ...f, carbs: isNaN(numeric) ? 0 : numeric } : f);
    setEditableFoods(nextFoods);
    const newTotal = Math.round(nextFoods.reduce((sum, f) => sum + (Number(f.carbs) || 0), 0));
    setTempCarbs(String(newTotal));
  };

  return (
    <View style={styles.overlay}>
      <View style={[styles.container, { backgroundColor: colors.surface }]}>
        <ScrollView style={styles.content}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Food Analysis Results</Text>
            <View style={styles.headerRight}>
              <View style={[styles.confidenceBadge, { backgroundColor: colors.background }]}>
                <Text style={[
                  styles.confidenceText,
                  { color: getConfidenceColor(result.overallConfidence) }
                ]}>
                  {getConfidenceText(result.overallConfidence)} Confidence
                </Text>
              </View>
              <TouchableOpacity style={[styles.closeIconButton, { backgroundColor: colors.background }]} onPress={onClose}>
                <X size={16} color={colors.text} />
              </TouchableOpacity>
            </View>
          </View>

          <LinearGradient
            colors={colors.gradient as [string, string, ...string[]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.summaryCard}
          >
            <Text style={styles.totalCarbsLabel}>Total Carbohydrates</Text>
            <Text style={styles.totalCarbsValue}>{editable ? `${tempCarbs || result.totalCarbs}g` : `${result.totalCarbs}g`}</Text>
          </LinearGradient>

          <View style={styles.foodsList}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Detected Foods</Text>
            {editable ? (
              editableFoods.map((food, index) => (
                <View key={index} style={[styles.foodItem, { backgroundColor: colors.background }]}> 
                  <View style={styles.foodHeader}>
                    <Text style={[styles.foodName, { color: colors.text }]}>{food.name}</Text>
                    <View style={[
                      styles.confidenceDot,
                      { backgroundColor: getConfidenceColor(food.confidence) }
                    ]} />
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={[styles.foodCarbs, { color: colors.textSecondary }]}>Carbs:</Text>
                    <TextInput
                      value={String(food.carbs)}
                      onChangeText={(t) => handleFoodCarbsChange(index, t)}
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor={colors.textSecondary}
                      style={[styles.input, { flex: 0, width: 80, color: colors.text, borderColor: colors.border }]}
                    />
                    <Text style={[styles.foodCarbs, { color: colors.textSecondary }]}>g</Text>
                  </View>
                </View>
              ))
            ) : (
              result.foods.map((food, index) => (
                <View key={index} style={[styles.foodItem, { backgroundColor: colors.background }]}> 
                  <View style={styles.foodHeader}>
                    <Text style={[styles.foodName, { color: colors.text }]}>{food.name}</Text>
                    <View style={[
                      styles.confidenceDot,
                      { backgroundColor: getConfidenceColor(food.confidence) }
                    ]} />
                  </View>
                  <Text style={[styles.foodCarbs, { color: colors.textSecondary }]}>{food.carbs}g carbs</Text>
                </View>
              ))
            )}
          </View>

          {editable && (
            <View style={[styles.editCard, { backgroundColor: colors.background }]}> 
              <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 12 }]}>Adjust Estimates</Text>
              <View style={{ gap: 12 }}>
                <View>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Carbs (g)</Text>
                  <TextInput
                    value={tempCarbs}
                    onChangeText={setTempCarbs}
                    keyboardType="numeric"
                    placeholder="e.g., 45"
                    placeholderTextColor={colors.textSecondary}
                    style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                  />
                </View>
                <View>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Insulin (units)</Text>
                  <TextInput
                    value={tempUnits}
                    onChangeText={setTempUnits}
                    keyboardType="numeric"
                    placeholder="optional"
                    placeholderTextColor={colors.textSecondary}
                    style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                  />
                </View>
              </View>
            </View>
          )}

          {result.suggestions.length > 0 && (
            <View style={[styles.suggestionsCard, { backgroundColor: colors.background }]}>
              <View style={styles.suggestionsHeader}>
                <AlertCircle size={20} color={colors.gradient[0]} />
                <Text style={[styles.suggestionsTitle, { color: colors.gradient[0] }]}>Suggestions</Text>
              </View>
              {result.suggestions.map((suggestion, index) => (
                <Text key={index} style={[styles.suggestion, { color: colors.gradient[0] }]}>
                  • {suggestion}
                </Text>
              ))}
            </View>
          )}
        </ScrollView>

        {editable && (
          <View style={[styles.footerActions, { borderTopColor: colors.border }]}> 
            <TouchableOpacity
              style={styles.saveButton}
              onPress={() => {
                const carbsNum = parseFloat(tempCarbs);
                const unitsNum = tempUnits.trim() === '' ? null : parseFloat(tempUnits);
                const safeCarbs = !isNaN(carbsNum) ? Math.round(carbsNum) : result.totalCarbs;
                const safeUnits = unitsNum === null || !isNaN(Number(unitsNum)) ? (unitsNum as number | null) : initialUnits;
                const foodsToSave = editable ? editableFoods : result.foods;
                onSave && onSave({ totalCarbs: safeCarbs, units: safeUnits, foods: foodsToSave });
                onClose();
              }}
            >
              <LinearGradient
                colors={colors.gradient as [string, string, ...string[]]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.saveButtonGradient}
              >
                <Text style={styles.saveText}>Save</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  container: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  content: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  confidenceBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  closeIconButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confidenceText: {
    fontSize: 12,
    fontWeight: '600',
  },
  summaryCard: {
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  totalCarbsLabel: {
    fontSize: 16,
    color: '#FFFFFF',
    marginBottom: 8,
  },
  totalCarbsValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  foodsList: {
    marginBottom: 20,
  },
  editCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  foodItem: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  foodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  foodName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  confidenceDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  foodCarbs: {
    fontSize: 14,
  },
  suggestionsCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  suggestionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  suggestionsTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  suggestion: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  footerActions: {
    padding: 20,
    borderTopWidth: 1,
  },
  saveButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  saveButtonGradient: {
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});