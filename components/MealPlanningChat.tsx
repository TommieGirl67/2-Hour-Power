import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { X, Send, Sparkles, ChefHat } from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';
import { MealPlan, MealPlanningService } from '../services/MealPlanningService';
import { ThemedTextInput } from './common/ThemedTextInput';
import { ThemedButton } from './common/ThemedButton';
import axios from 'axios';

interface MealPlanningChatProps {
  visible: boolean;
  onClose: () => void;
  onMealPlanGenerated: (plan: MealPlan) => void;
}

interface ChatMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:3001';

export const MealPlanningChat: React.FC<MealPlanningChatProps> = ({
  visible,
  onClose,
  onMealPlanGenerated,
}) => {
  const { colors } = useTheme();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      text: "Hi! I'm your AI meal planning assistant. I can help you create personalized meal plans optimized for your glucose levels. What would you like me to help you with today?",
      isUser: false,
      timestamp: new Date(),
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const mealPlanningService = new MealPlanningService();

  const quickSuggestions = [
    "Plan my meals for tomorrow",
    "Create a low-carb meal plan",
    "I need breakfast ideas under 30g carbs",
    "Plan a week of dinners",
    "What should I eat before exercise?"
  ];

  const sendMessage = async (messageText: string) => {
    if (!messageText.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      text: messageText,
      isUser: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      // Call backend API for AI response
      const response = await axios.post(`${BACKEND_URL}/api/chat/analyze`, {
        user_id: 'default-user-id', // TODO: Replace with actual user ID
        message: messageText,
        glucoseContext: {
          // Add any relevant glucose context here
        }
      }, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.status < 200 || response.status >= 300) {
        throw new Error('Failed to get AI response');
      }

      const data = response.data;
      const aiResponse = data.data?.response || 'I apologize, but I\'m having trouble processing your request right now.';

      const botMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: aiResponse,
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, botMessage]);

      // Check if we should generate a meal plan based on the conversation
      const lowerText = messageText.toLowerCase();
      if (lowerText.includes('plan') && (lowerText.includes('meal') || lowerText.includes('tomorrow') || lowerText.includes('today'))) {
        // Generate actual meal plan
        const plan = await mealPlanningService.generateDailyMealPlan(new Date(), {
          targetCarbs: lowerText.includes('low carb') ? 100 : 150,
          preferences: ['diabetes-friendly', 'balanced'],
          restrictions: []
        });

        const planMessage: ChatMessage = {
          id: (Date.now() + 2).toString(),
          text: `Perfect! I've created your meal plan with ${plan.totalCarbs}g total carbs and an estimated ${plan.estimatedTimeInRange}% time in range. The plan includes ${plan.meals.length} meals optimized for stable glucose levels.`,
          isUser: false,
          timestamp: new Date(),
        };

        setMessages(prev => [...prev, planMessage]);
        onMealPlanGenerated(plan);
      }
    } catch (error) {
      console.error('Error in meal planning chat:', error);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: "I'm sorry, I'm having trouble processing your request right now. Please try again in a moment.",
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const renderMessage = (message: ChatMessage) => (
    <View
      key={message.id}
      style={[
        styles.messageContainer,
        message.isUser ? styles.userMessage : styles.botMessage
      ]}
    >
      {!message.isUser && (
        <View style={[styles.botAvatar, { backgroundColor: colors.gradient[0] }]}>
          <ChefHat size={16} color="#FFFFFF" />
        </View>
      )}
      
      <View style={[
        styles.messageBubble,
        message.isUser 
          ? [styles.userBubble, { backgroundColor: colors.gradient[0] }]
          : [styles.botBubble, { backgroundColor: colors.surface, borderColor: colors.border }]
      ]}>
        <Text style={[
          styles.messageText,
          { color: message.isUser ? '#FFFFFF' : colors.text }
        ]}>
          {message.text}
        </Text>
      </View>
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <LinearGradient
          colors={colors.gradient as any}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIcon}>
                <Sparkles size={24} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.headerTitle}>AI Meal Planner</Text>
                <Text style={styles.headerSubtitle}>Personalized nutrition assistant</Text>
              </View>
            </View>
            
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <X size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <KeyboardAvoidingView 
          style={styles.chatContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {/* Messages */}
          <ScrollView 
            style={styles.messagesContainer}
            contentContainerStyle={styles.messagesContent}
            showsVerticalScrollIndicator={false}
          >
            {messages.map(renderMessage)}
            
            {/* Quick Suggestions */}
            {messages.length === 1 && (
              <View style={styles.suggestionsContainer}>
                <Text style={[styles.suggestionsTitle, { color: colors.textSecondary }]}>
                  Quick suggestions:
                </Text>
                {quickSuggestions.map((suggestion, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[styles.suggestionButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    onPress={() => sendMessage(suggestion)}
                  >
                    <Text style={[styles.suggestionText, { color: colors.text }]}>
                      {suggestion}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            
            {/* Loading indicator */}
            {isLoading && (
              <View style={styles.loadingContainer}>
                <View style={[styles.typingIndicator, { backgroundColor: colors.surface }]}>
                  <Text style={[styles.typingText, { color: colors.textSecondary }]}>
                    AI is thinking...
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Input */}
          <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
            <ThemedTextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder="Ask about meal planning..."
              multiline
              maxLength={500}
              containerStyle={styles.textInput}
            />
            <ThemedButton
              title=""
              variant="primary"
              onPress={() => sendMessage(inputText)}
              disabled={!inputText.trim() || isLoading}
              icon={<Send size={20} color="#FFFFFF" />}
              buttonStyle={{
                ...styles.sendButton,
                backgroundColor: inputText.trim() ? colors.gradient[0] : colors.border
              }}
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.9,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatContainer: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 8,
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'flex-end',
  },
  userMessage: {
    justifyContent: 'flex-end',
    flexDirection: 'row-reverse',
  },
  botMessage: {
    justifyContent: 'flex-start',
  },
  botAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    marginBottom: 4,
  },
  messageBubble: {
    maxWidth: '80%',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  userBubble: {
    borderBottomRightRadius: 4,
    marginLeft: 8,
  },
  botBubble: {
    borderBottomLeftRadius: 4,
    borderWidth: 1,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  suggestionsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  suggestionsTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  suggestionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  suggestionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  textInput: {
    flex: 1,
  },
  sendButton: {
    borderRadius: 24,
    width: 48,
    height: 48,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  typingIndicator: {
    width: 100,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C7C7CC',
  },
  typingText: {
    fontSize: 14,
    fontWeight: '500',
  },
});