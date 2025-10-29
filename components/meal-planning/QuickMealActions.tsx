import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Modal, TextInput } from 'react-native';
import { Camera as CameraIcon, MessageCircle } from 'lucide-react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useTheme } from '../../contexts/ThemeContext';
import ThemedCard from '../common/ThemedCard';
import { ThemedButton } from '../common/ThemedButton';
import * as ImagePicker from 'expo-image-picker';
import { FoodAnalysisService } from '../../services/FoodAnalysisService';
import type { FoodAnalysisResult as FoodAnalysisResultType } from '../../services/FoodAnalysisService';
import { useAuth } from '../../contexts/AuthContext';
import { useDiabetesProfile } from '../../contexts/DiabetesProfileContext';
import { useHealthData } from '../../contexts/HealthDataContext';
import { learningService } from '../../services/LearningService';
import { FoodAnalysisResult as FoodAnalysisResultModal } from '../FoodAnalysisResult';
import { MealPlansApi } from '../../services/MealPlansApi';

type QuickMealActionsProps = {
  onAskGlucy?: () => void;
  onOpenChat?: () => void;
};

export const QuickMealActions: React.FC<QuickMealActionsProps> = ({ onAskGlucy, onOpenChat }) => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { profile } = useDiabetesProfile();
  const { addFoodLog, addInsulinLog } = useHealthData();

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<FoodAnalysisResultType | null>(null);
  const [estimatedInsulin, setEstimatedInsulin] = useState<number | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [tempCarbs, setTempCarbs] = useState<string>('');
  const [tempUnits, setTempUnits] = useState<string>('');

  const parseRatio = (ratio: string | number | undefined): number | null => {
    if (!ratio && ratio !== 0) return null;
    if (typeof ratio === 'number') return ratio > 0 ? ratio : null;
    const numeric = parseFloat(String(ratio).replace(/[^0-9.]/g, ''));
    return isNaN(numeric) || numeric <= 0 ? null : numeric;
  };

  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Camera access is required to take a meal photo.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        quality: 0.7,
      });

      // @ts-ignore: expo-image-picker type sometimes differs
      if (result.canceled) return;
      // @ts-ignore: support both new and old API shapes
      const imageUri = result.assets?.[0]?.uri || result.uri;
      if (!imageUri) return;

      setIsAnalyzing(true);
      const analysisResult = await FoodAnalysisService.analyzeFoodImage(imageUri, user?.id);
      setAnalysis(analysisResult);

      // Estimate insulin using user's ratio if available
      const ratioValue = parseRatio(profile?.insulin_to_carb_ratio);
      if (ratioValue) {
        setEstimatedInsulin(Math.round((analysisResult.totalCarbs / ratioValue) * 10) / 10);
      } else if (analysisResult.estimatedInsulin) {
        setEstimatedInsulin(analysisResult.estimatedInsulin);
      } else {
        setEstimatedInsulin(null);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to analyze meal photo';
      Alert.alert('Analysis Error', message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleOpenCamera = async () => {
    try {
      if (!permission || !permission.granted) {
        const response = await requestPermission();
        if (!response.granted) {
          Alert.alert('Permission needed', 'Camera access is required to take a meal photo.');
          return;
        }
      }
      setIsCameraOpen(true);
    } catch (e) {
      await handleTakePhoto();
    }
  };

  const handleCaptureAndAnalyze = async () => {
    try {
      if (!cameraRef.current) return;
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7, skipProcessing: true } as any);
      const imageUri = (photo as any)?.uri;
      if (!imageUri) return;

      setIsCameraOpen(false);
      setIsAnalyzing(true);
      const analysisResult = await FoodAnalysisService.analyzeFoodImage(imageUri, user?.id);
      setAnalysis(analysisResult);

      const ratioValue = parseRatio(profile?.insulin_to_carb_ratio);
      if (ratioValue) {
        setEstimatedInsulin(Math.round((analysisResult.totalCarbs / ratioValue) * 10) / 10);
      } else if (analysisResult.estimatedInsulin) {
        setEstimatedInsulin(analysisResult.estimatedInsulin);
      } else {
        setEstimatedInsulin(null);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to capture or analyze photo';
      Alert.alert('Camera Error', message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleConfirmLog = async () => {
    if (!analysis) return;
    try {
      const description = analysis.foods.map(f => f.name).join(', ');
      const timestamp = new Date();
      // Save to context (local UI)
      addFoodLog({
        description,
        carbs: Math.round(analysis.totalCarbs),
        confidence: analysis.overallConfidence,
        timestamp,
      });
      if (estimatedInsulin !== null && !isNaN(estimatedInsulin)) {
        addInsulinLog({
          type: 'rapid',
          units: estimatedInsulin,
          timestamp,
        });
      }
      // Persist to Supabase meal_plans
      await MealPlansApi.addMealToTodayPlan({
        timestamp: timestamp.toISOString(),
        description,
        carbs: Math.round(analysis.totalCarbs),
        confidence: analysis.overallConfidence,
        units: estimatedInsulin ?? null,
        foods: analysis.foods,
      });
      Alert.alert('Logged', 'Meal has been saved.');
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to save meal';
      Alert.alert('Save Error', message);
    }
  };

  // Optional: show insulin suggestion using learning service
  const insulinSuggestion = async () => {
    if (!analysis) return null;
    const suggestion = await learningService.getInsulinSuggestion({
      carbs: analysis.totalCarbs,
      currentGlucose: undefined,
      targetGlucose: undefined,
      profileICR: profile?.insulin_to_carb_ratio ?? null,
      time: new Date(),
    });
    return suggestion;
  };

  return (
    <ThemedCard style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Log Your Meal</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Quick and smart meal logging with AI assistance
        </Text>
      </View>

      {/* Quick Action Buttons */}
      <View style={styles.actionsGrid}>
        <TouchableOpacity style={[styles.actionButton, { backgroundColor: colors.background }]} onPress={handleOpenCamera}>
          <View style={[styles.actionIcon, { backgroundColor: colors.gradient[0] + '20' }]}> 
            <CameraIcon size={24} color={colors.gradient[0]} />
          </View>
          <Text style={[styles.actionLabel, { color: colors.text }]}>Photo</Text>
          <Text style={[styles.actionSubtext, { color: colors.textSecondary }]}>Snap & analyze</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.actionButton, { backgroundColor: colors.background }]} onPress={onAskGlucy}> 
          <View style={[styles.actionIcon, { backgroundColor: '#9B59B6' + '20' }]}> 
            <MessageCircle size={24} color="#9B59B6" />
          </View>
          <Text style={[styles.actionLabel, { color: colors.text }]}>Ask Glucy</Text>
          <Text style={[styles.actionSubtext, { color: colors.textSecondary }]}>Describe meal</Text>
        </TouchableOpacity>
      </View>

      {/* Meal Preview */}
      {(isAnalyzing || analysis) && (
        <View style={[styles.recognitionDemo, { backgroundColor: colors.background }]}> 
          <View style={styles.demoHeader}>
            <CameraIcon size={20} color={colors.gradient[0]} />
            <Text style={[styles.demoTitle, { color: colors.text }]}>MEAL PREVIEW</Text>
          </View>
          {isAnalyzing && (
            <View style={{ paddingVertical: 12, alignItems: 'center' }}>
              <ActivityIndicator color={colors.gradient[0]} />
              <Text style={{ marginTop: 8, color: colors.textSecondary }}>Analyzing photo...</Text>
            </View>
          )}
          {!isAnalyzing && analysis && (
            <>
              <Text style={[styles.demoDescription, { color: colors.textSecondary }]}> 
                {analysis.foods.map(f => f.name).join(', ')}
              </Text>
              <View style={styles.demoStats}>
                <View style={styles.demoStat}>
                  <Text style={[styles.demoStatLabel, { color: colors.textSecondary }]}>🎯 Estimated:</Text>
                  <Text style={[styles.demoStatValue, { color: colors.gradient[0] }]}>{Math.round(analysis.totalCarbs)}g carbs</Text>
                </View>
                <View style={styles.demoStat}>
                  <Text style={[styles.demoStatLabel, { color: colors.textSecondary }]}>💉 Suggested:</Text>
                  <Text style={[styles.demoStatValue, { color: colors.gradient[0] }]}>{estimatedInsulin !== null ? `${estimatedInsulin} units` : '—'}</Text>
                </View>
              </View>
              <View style={styles.demoActions}>
                <ThemedButton
                  title="Confirm"
                  variant="primary"
                  size="small"
                  buttonStyle={styles.demoButton}
                  onPress={handleConfirmLog}
                />
                <ThemedButton
                  title="Adjust"
                  variant="outline"
                  size="small"
                  buttonStyle={styles.demoButton}
                  onPress={() => setShowDetails(true)}
                />
              </View>
            </>
          )}
        </View>
      )}
      {/* Details Modal */}
      <Modal visible={showDetails} animationType="slide" transparent onRequestClose={() => setShowDetails(false)}>
        {analysis && (
          <FoodAnalysisResultModal
            result={{
              foods: analysis.foods,
              totalCarbs: Math.round(analysis.totalCarbs),
              overallConfidence: analysis.overallConfidence,
              suggestions: analysis.suggestions || [],
            }}
            editable
            initialUnits={estimatedInsulin}
            onSave={({ totalCarbs, units, foods }) => {
              setAnalysis({ ...analysis, totalCarbs, foods });
              setEstimatedInsulin(units ?? null);
            }}
            onClose={() => setShowDetails(false)}
          />
        )}
      </Modal>
      {/* Camera Modal */}
      <Modal visible={isCameraOpen} animationType="slide" transparent>
        <View style={styles.cameraModal}>
          <View style={[styles.cameraContainer, { backgroundColor: colors.background }]}>
            <CameraView
              ref={(ref) => { cameraRef.current = ref; }}
              style={{ flex: 1, borderRadius: 12, overflow: 'hidden' }}
              facing="back"
            />
            <View style={styles.cameraControls}>
              <TouchableOpacity style={[styles.closeButton, { backgroundColor: colors.background }]} onPress={() => setIsCameraOpen(false)}>
                <Text style={{ color: colors.text }}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.captureButton, { backgroundColor: colors.gradient[0] }]} onPress={handleCaptureAndAnalyze} />
            </View>
          </View>
        </View>
      </Modal>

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
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
    minWidth: '45%',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  actionSubtext: {
    fontSize: 12,
    textAlign: 'center',
  },
  recognitionDemo: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  demoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  demoTitle: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  demoDescription: {
    fontSize: 14,
    fontStyle: 'italic',
    marginBottom: 8,
  },
  demoResult: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  demoStats: {
    gap: 6,
    marginBottom: 16,
  },
  demoStat: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  demoStatLabel: {
    fontSize: 14,
  },
  demoStatValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  demoActions: {
    flexDirection: 'row',
    gap: 8,
  },
  demoButton: {
    flex: 1,
  },
  cameraModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  cameraContainer: {
    width: '100%',
    height: '80%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  cameraControls: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 12,
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  closeButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignSelf: 'flex-end',
    marginRight: 16,
    marginTop: 16,
  },
});