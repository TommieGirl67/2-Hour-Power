import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useNightscout } from '../contexts/NightscoutContext';
import { Ionicons } from '@expo/vector-icons';
import { ThemedTextInput } from './common/ThemedTextInput';
import { ThemedButton } from './common/ThemedButton';

interface NightscoutTreatmentLoggerProps {
  visible: boolean;
  onClose: () => void;
  initialType?: 'carbs' | 'insulin' | 'glucose';
}

export const NightscoutTreatmentLogger: React.FC<NightscoutTreatmentLoggerProps> = ({
  visible,
  onClose,
  initialType = 'carbs',
}) => {
  const { isConfigured, isConnected, addCarbs, addInsulin, addGlucoseReading } = useNightscout();
  
  const [treatmentType, setTreatmentType] = useState<'carbs' | 'insulin' | 'glucose'>(initialType);
  const [value, setValue] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!isConfigured || !isConnected) {
      Alert.alert('Error', 'Nightscout is not connected. Please configure it first.');
      return;
    }

    const numValue = parseFloat(value);
    if (isNaN(numValue) || numValue <= 0) {
      Alert.alert('Error', 'Please enter a valid positive number.');
      return;
    }

    setIsSubmitting(true);
    try {
      let success = false;
      
      switch (treatmentType) {
        case 'carbs':
          success = await addCarbs(numValue, notes);
          break;
        case 'insulin':
          success = await addInsulin(numValue, 'Bolus', notes);
          break;
        case 'glucose':
          success = await addGlucoseReading(numValue, notes);
          break;
      }

      if (success) {
        Alert.alert('Success', `${treatmentType.charAt(0).toUpperCase() + treatmentType.slice(1)} logged successfully!`);
        handleClose();
      } else {
        Alert.alert('Error', 'Failed to log treatment. Please try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to log treatment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setValue('');
    setNotes('');
    setTreatmentType(initialType);
    onClose();
  };

  const getTreatmentIcon = () => {
    switch (treatmentType) {
      case 'carbs':
        return 'nutrition';
      case 'insulin':
        return 'medical';
      case 'glucose':
        return 'pulse';
      default:
        return 'add';
    }
  };

  const getTreatmentLabel = () => {
    switch (treatmentType) {
      case 'carbs':
        return 'Carbohydrates (g)';
      case 'insulin':
        return 'Insulin (units)';
      case 'glucose':
        return 'Glucose (mg/dL)';
      default:
        return 'Value';
    }
  };

  const getTreatmentPlaceholder = () => {
    switch (treatmentType) {
      case 'carbs':
        return 'Enter carbs in grams';
      case 'insulin':
        return 'Enter insulin units';
      case 'glucose':
        return 'Enter glucose reading';
      default:
        return 'Enter value';
    }
  };

  if (!isConfigured) {
    return (
      <Modal visible={visible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.notConfigured}>
              <Ionicons name="add-circle-outline" size={48} color="#007AFF" />
              <Text style={styles.notConfiguredTitle}>Nightscout Not Configured</Text>
              <Text style={styles.notConfiguredText}>
                Please configure Nightscout in your profile settings to log treatments.
              </Text>
              <TouchableOpacity style={styles.configureButton} onPress={handleClose}>
                <Text style={styles.configureButtonText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  if (!isConnected) {
    return (
      <Modal visible={visible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.disconnected}>
              <Ionicons name="wifi-outline" size={48} color="#F44336" />
              <Text style={styles.disconnectedTitle}>Nightscout Disconnected</Text>
              <Text style={styles.disconnectedText}>
                Please check your Nightscout connection and try again.
              </Text>
              <TouchableOpacity style={styles.configureButton} onPress={handleClose}>
                <Text style={styles.configureButtonText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Log Treatment</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {/* Treatment Type Selector */}
            <View style={styles.typeSelector}>
              <Text style={styles.sectionTitle}>Treatment Type</Text>
              <View style={styles.typeButtons}>
                {(['carbs', 'insulin', 'glucose'] as const).map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeButton,
                      treatmentType === type && styles.typeButtonActive,
                    ]}
                    onPress={() => setTreatmentType(type)}
                  >
                    <Ionicons
                      name={getTreatmentIcon()}
                      size={20}
                      color={treatmentType === type ? 'white' : '#666'}
                    />
                    <Text
                      style={[
                        styles.typeButtonText,
                        treatmentType === type && styles.typeButtonTextActive,
                      ]}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Value Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>{getTreatmentLabel()}</Text>
              <ThemedTextInput
                value={value}
                onChangeText={setValue}
                placeholder={getTreatmentPlaceholder()}
                keyboardType="numeric"
                autoFocus
                variant="outlined"
              />
            </View>

            {/* Notes Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Notes (Optional)</Text>
              <ThemedTextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Add any notes about this treatment..."
                multiline
                numberOfLines={3}
                variant="outlined"
                containerStyle={styles.notesInput}
              />
            </View>

            {/* Submit Button */}
            <ThemedButton
              title={isSubmitting ? 'Logging...' : 'Log Treatment'}
              variant="primary"
              fullWidth
              onPress={handleSubmit}
              disabled={isSubmitting || !value.trim()}
              loading={isSubmitting}
              icon={!isSubmitting ? <Ionicons name="checkmark" size={20} color="white" /> : undefined}
              iconPosition="left"
              buttonStyle={styles.submitButton}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 20,
  },
  notConfigured: {
    alignItems: 'center',
    padding: 40,
  },
  notConfiguredTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  notConfiguredText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  disconnected: {
    alignItems: 'center',
    padding: 40,
  },
  disconnectedTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  disconnectedText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  configureButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  configureButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
  },
  typeSelector: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 12,
  },
  typeButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: '#f9f9f9',
  },
  typeButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  typeButtonText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  typeButtonTextActive: {
    color: 'white',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  notesInput: {
    height: 80,
  },
  submitButton: {
    marginTop: 8,
  },
}); 