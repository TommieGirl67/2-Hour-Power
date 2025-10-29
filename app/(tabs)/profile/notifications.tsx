import React, { useState } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, FlatList } from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';
import ThemedCard from '../../../components/common/ThemedCard';
import { ThemedHeader } from '../../../components/common/ThemedHeader';
import { ArrowLeft, Bell, CheckCircle2, X } from 'lucide-react-native';
import { router } from 'expo-router';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  actionLabel?: string;
}

const initialNotifications: NotificationItem[] = [
  { id: '1', title: 'High Glucose Detected', body: 'Your glucose is above target. Consider a correction.', actionLabel: 'Open Dashboard' },
  { id: '2', title: 'Pattern Recognition', body: 'Frequent highs after dinner. View insights.', actionLabel: 'View Insights' },
];

export default function NotificationsScreen() {
  const { colors } = useTheme();
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialNotifications);

  const dismiss = (id: string) => setNotifications((prev) => prev.filter((n) => n.id !== id));

  const onAction = (n: NotificationItem) => {
    if (n.actionLabel?.includes('Dashboard')) router.push('/(tabs)/dashboard');
    else router.push('/(tabs)');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ThemedHeader
        title="Notifications"
        leftContent={
          <TouchableOpacity onPress={() => router.back()}>
            <ArrowLeft size={24} color="#FFFFFF" />
          </TouchableOpacity>
        }
      />

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20, gap: 12 }}
        renderItem={({ item }) => (
          <ThemedCard>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
              <View style={{ marginTop: 2 }}>
                <Bell size={20} color={colors.gradient[0]} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 4 }}>{item.title}</Text>
                <Text style={{ color: colors.textSecondary, marginBottom: 12 }}>{item.body}</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {item.actionLabel ? (
                    <TouchableOpacity onPress={() => onAction(item)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.background }}>
                      <Text style={{ color: colors.gradient[0], fontWeight: '600' }}>{item.actionLabel}</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity onPress={() => dismiss(item.id)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: colors.border }}>
                    <Text style={{ color: colors.text }}>Dismiss</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </ThemedCard>
        )}
        ListEmptyComponent={<Text style={{ color: colors.textSecondary, textAlign: 'center', marginTop: 40 }}>No notifications</Text>}
      />
    </SafeAreaView>
  );
}