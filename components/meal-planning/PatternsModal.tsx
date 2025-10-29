import React from 'react';
import { Modal, View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { ThemedButton } from '../common/ThemedButton';
import { learningService } from '../../services/LearningService';

type PatternsModalProps = {
  visible: boolean;
  onClose: () => void;
};

export const PatternsModal: React.FC<PatternsModalProps> = ({ visible, onClose }) => {
  const { colors } = useTheme();
  const [insights, setInsights] = React.useState<{ inRange: { name: string; note: string }[]; spiky: { name: string; note: string }[] }>({ inRange: [], spiky: [] });

  React.useEffect(() => {
    if (!visible) return;
    (async () => {
      const i = await learningService.getFoodImpactInsights();
      setInsights(i);
    })();
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: colors.card }]}> 
          <Text style={[styles.title, { color: colors.text }]}>Your food impact patterns</Text>
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Foods that kept blood sugar in range</Text>
            {insights.inRange.length === 0 ? (
              <Text style={{ color: colors.textSecondary }}>No patterns yet</Text>
            ) : insights.inRange.map((item) => (
              <Text key={`in-${item.name}`} style={{ color: colors.text }}>• {item.name} ({item.note})</Text>
            ))}

            <View style={{ height: 16 }} />

            <Text style={[styles.sectionTitle, { color: colors.text }]}>Foods that caused spikes</Text>
            {insights.spiky.length === 0 ? (
              <Text style={{ color: colors.textSecondary }}>No patterns yet</Text>
            ) : insights.spiky.map((item) => (
              <Text key={`sp-${item.name}`} style={{ color: colors.text }}>• {item.name} ({item.note})</Text>
            ))}
          </ScrollView>
          <ThemedButton title="Dismiss" variant="outline" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  card: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    maxHeight: '80%',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  content: {
    gap: 8,
    paddingBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
});

