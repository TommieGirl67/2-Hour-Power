import React from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Modal,
  ScrollView
} from 'react-native';
import ThemedCard from './common/ThemedCard';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, X, Utensils, Activity, Droplet, TrendingUp } from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';

interface AutoLogConfirmationProps {
  data: any;
  onConfirm: (confirmedData: any) => void;
  onDismiss: () => void;
}

export const AutoLogConfirmation: React.FC<AutoLogConfirmationProps> = ({
  data,
  onConfirm,
  onDismiss,
}) => {
  const { colors } = useTheme();

  const getItemIcon = (type: string) => {
    switch (type) {
      case 'glucose':
        return <TrendingUp size={20} color={colors.gradient[0]} />;
      case 'food':
        return <Utensils size={20} color={colors.gradient[1]} />;
      case 'exercise':
        return <Activity size={20} color="#00B386" />;
      case 'insulin':
        return <Droplet size={20} color="#9B59B6" />;
      default:
        return null;
    }
  };

  const formatItemText = (type: string, item: any) => {
    switch (type) {
      case 'glucose':
        return `Glucose: ${item.value} mg/dL`;
      case 'food':
        return `Food: ${item.description} (${item.carbs}g carbs)`;
      case 'exercise':
        return `Exercise: ${item.activityType} for ${item.duration} minutes`;
      case 'insulin':
        return `Insulin: ${item.units} units ${item.type} acting`;
      default:
        return '';
    }
  };

  const logItems = Object.entries(data || {}).filter(([key, value]) => value);

  if (logItems.length === 0) {
    return null;
  }

  return (
    <Modal
      visible={true}
      transparent
      animationType="slide"
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}> {/* This is the modal overlay, not a card */}
        <View style={[styles.container, { backgroundColor: colors.surface }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Confirm Auto-Log</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              I detected the following health data from your message:
            </Text>
          </View>

          <ScrollView style={styles.itemsList}>
            {logItems.map(([type, item]) => ( // Each log item can be a flat card
              <ThemedCard key={type} style={styles.logItem} variant="flat" padding={16}>
                <View style={styles.itemHeader}>
                  {getItemIcon(type)}
                  <Text style={[styles.itemText, { color: colors.text }]}>
                    {formatItemText(type, item)}
                  </Text>
                </View>
              </ThemedCard>
            ))}
          </ScrollView>

          <View style={styles.actions}>
            <TouchableOpacity 
              style={[styles.dismissButton, { backgroundColor: colors.background }]}
              onPress={onDismiss}
            >
              <X size={20} color={colors.textSecondary} />
              <Text style={[styles.dismissText, { color: colors.textSecondary }]}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.confirmButton}
              onPress={() => onConfirm(data)}
            >
              <LinearGradient
                colors={colors.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.confirmButtonGradient}
              >
                <Check size={20} color="#FFFFFF" />
                <Text style={styles.confirmText}>Log Data</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    borderTopLeftRadius: 20, // Keep specific top border radius for modal
    borderTopRightRadius: 20, // Keep specific top border radius for modal
    maxHeight: '70%',
    // ThemedCard will handle padding, shadow, and background
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 22,
  },
  itemsList: {
    maxHeight: 200,
  },
  logItem: {
    marginBottom: 12,
    // ThemedCard handles borderRadius, padding, shadow, and background
    // Remove these styles from here as ThemedCard will provide them
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemText: {
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  dismissButton: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  dismissText: {
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  confirmButtonGradient: {
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  confirmText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});