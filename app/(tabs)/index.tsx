import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
  Dimensions,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Mic, Send, Camera, Activity, X } from 'lucide-react-native';
import { useLocalSearchParams } from 'expo-router';
import { useHealthData } from '../../contexts/HealthDataContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { useDiabetesProfile } from '../../contexts/DiabetesProfileContext';
import { ChatMessage } from '../../components/ChatMessage';
import { GlucoseDisplay } from '../../components/GlucoseDisplay';
import { VoiceRecorder } from '../../components/VoiceRecorder';
import { AutoLogConfirmation } from '../../components/AutoLogConfirmation';
import { FoodScannerModal } from '../../components/FoodScannerModal';
import { MealPlanningService } from '../../services/MealPlanningService';
import { ChatMessageService } from '../../services/ChatMessageService';

// import { ThemedTextInput } from '../../components/common/ThemedTextInput';
import { ThemedButton } from '../../components/common/ThemedButton';

import { ThemedHeader } from '../../components/common/ThemedHeader';
import ThemedCard from '../../components/common/ThemedCard';
import axios from 'axios';
// Backend API configuration - use environment variable directly
const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

if (!BACKEND_URL) {
  throw new Error('Missing required environment variable: EXPO_PUBLIC_BACKEND_URL');
}

const { width } = Dimensions.get('window');

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

export default function ChatScreen() {
  const params = useLocalSearchParams();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: "Hi there! I'm Glucy, your personal diabetes assistant. I'm here to help you manage your diabetes journey with care and understanding. How are you feeling today? You can tell me about your meals, glucose levels, exercise, or any concerns you have. I'm here to support you every step of the way! 💙",
      isUser: false,
      timestamp: new Date(),
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [pendingLogs, setPendingLogs] = useState<any>(null);
  const [currentMealPlan, setCurrentMealPlan] = useState<any>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [showFoodScannerModal, setShowFoodScannerModal] = useState(false);
  const [attachedImage, setAttachedImage] = useState<{ uri: string; base64: string } | null>(null);
  
  const flatListRef = useRef<FlatList>(null);
  const { currentGlucose, addMessage, extractDataFromMessage, getRecentFoodLogs } = useHealthData();
  const { isDark, colors } = useTheme();
  const { user } = useAuth();
  const { profile } = useDiabetesProfile();

  const mealPlanningService = new MealPlanningService();

  // Animation for typing indicator
  const dotAnimation1 = useRef(new Animated.Value(0)).current;
  const dotAnimation2 = useRef(new Animated.Value(0)).current;
  const dotAnimation3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isLoading) {
      startTypingAnimation();
    } else {
      stopTypingAnimation();
    }
  }, [isLoading]);

  useEffect(() => {
    // Load current meal plan when component mounts
    loadCurrentMealPlan();
    // Load existing messages from database
    loadMessages();
  }, []);

  // Handle pre-populated message from dashboard
  useEffect(() => {
    if (params.message && typeof params.message === 'string') {
      setInputText(params.message);
      // Clear the parameter to prevent re-setting on subsequent renders
      delete params.message;
    }
  }, [params.message]);

  const loadMessages = async () => {
    try {
      const savedConversations = await ChatMessageService.getConversations();
      if (savedConversations.length > 0) {
        // Convert database format to component format
        const formattedMessages = savedConversations.flatMap((row: any) => [
          {
            id: row.id + '-user',
            text: row.message,
            isUser: true,
            timestamp: new Date(row.created_at),
          },
          {
            id: row.id + '-ai',
            text: row.ai_response,
            isUser: false,
            timestamp: new Date(row.created_at),
          },
        ]);
        setMessages(formattedMessages);
      }
    } catch (error) {
      return;
      // console.error('Error loading messages:', error);
    }
  };

  const loadCurrentMealPlan = async () => {
    try {
      const today = new Date();
      const plan = await mealPlanningService.getMealPlan(today);
      setCurrentMealPlan(plan);
    } catch (error) {
      console.error('Error loading current meal plan:', error);
    }
  };

  const startTypingAnimation = () => {
    const animateDot = (animation: Animated.Value, delay: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(animation, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(animation, {
            toValue: 0,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      ).start();
    };

    animateDot(dotAnimation1, 0);
    animateDot(dotAnimation2, 200);
    animateDot(dotAnimation3, 400);
  };

  const stopTypingAnimation = () => {
    dotAnimation1.stopAnimation();
    dotAnimation2.stopAnimation();
    dotAnimation3.stopAnimation();
    dotAnimation1.setValue(0);
    dotAnimation2.setValue(0);
    dotAnimation3.setValue(0);
  };

  const sendMessage = async (messageText: string) => {
    if (!messageText.trim()) return;

    const userMessage = {
      id: Date.now().toString(),
      text: messageText,
      isUser: true,
      timestamp: new Date(),
      image: attachedImage?.uri,
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setAttachedImage(null);
    setIsLoading(true);
    startTypingAnimation();

    try {
      // Get recent food logs for AI context
      const recentFoodLogs = getRecentFoodLogs(7); // Last 7 days
      
      // Call the backend API instead of Claude directly
      const response = await axios.post(`${BACKEND_URL}/api/chat/analyze`, {
        message: messageText,
        currentGlucose,
        userProfile: profile,
        recentFoodLogs,
        currentMealPlan,
        user_id: user?.id,
        imageData: attachedImage?.base64,
      }, {
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (response.status < 200 || response.status >= 300) {
        const errorData = response.data;
        throw new Error(errorData.error || 'Failed to get AI response');
      }
      
      const data = response.data;
      const responseText = data.data.response;

      if (!responseText) {
        throw new Error('No response from AI service');
      }

      const botMessage = {
        id: (Date.now() + 1).toString(),
        text: responseText,
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, botMessage]);
      setIsLoading(false);
      stopTypingAnimation();

      // Extract health data from the user's message
      const extractedData = extractDataFromMessage(messageText);
      if (extractedData && Object.keys(extractedData).length > 0) {
        setPendingLogs(extractedData);
      }

      // Log the conversation (user message + AI response) in chat_conversations
      await ChatMessageService.logConversation({
        message: messageText,
        ai_response: responseText,
        auto_logged_data: extractedData || null,
        glucose_context: currentGlucose || null,
      });

      addMessage(userMessage, botMessage);
    } catch (error) {
      console.error('Error sending message:', error);
      
      // Provide more specific error messages based on the error type
      let errorMessage = "I'm sorry, I'm having trouble connecting right now. Please try again in a moment. In the meantime, remember to monitor your glucose levels and take care of yourself! 💙";
      
      if (error instanceof Error) {
        if (error.message.includes('Backend service error')) {
          errorMessage = "I'm having trouble connecting to the AI service. Please try again in a moment.";
        } else if (error.message.includes('Invalid response format')) {
          errorMessage = "I received an unexpected response format. Please try again.";
        } else if (error.message.includes('Failed to get AI response')) {
          errorMessage = "I'm having trouble processing your request. Please try again in a moment.";
        }
      }
      
      const errorBotMessage = {
        id: (Date.now() + 1).toString(),
        text: errorMessage,
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorBotMessage]);
      
      // Still try to extract data from user message
      const extractedData = extractDataFromMessage(messageText);
      if (extractedData && Object.keys(extractedData).length > 0) {
        setPendingLogs(extractedData);
      }
    } finally {
      setIsLoading(false);
      stopTypingAnimation();
    }
  };

  const handleImageCaptured = (uri: string, base64: string) => {
    setAttachedImage({ uri, base64 });
    setShowFoodScannerModal(false);
  };

  const clearAttachedImage = () => {
    setAttachedImage(null);
  };

  const confirmLogs = (confirmedData: any) => {
    console.log('Confirmed logs:', confirmedData);
    setPendingLogs(null);
  };

  const dismissLogs = () => {
    setPendingLogs(null);
  };

  useEffect(() => {
    // Only auto-scroll when a new message is added, not during typing or loading states
    if (messages.length > 0) {
      const timer = setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: false });
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [messages.length]); // Changed dependency to messages.length instead of messages

  const renderTypingIndicator = () => {
    return (
      <View style={[styles.loadingContainer, { opacity: isLoading ? 1 : 0, height: isLoading ? 'auto' : 0 }]}>
        {isLoading && (
          <ThemedCard style={styles.typingIndicator} padding={12} variant="flat">
            <View style={styles.typingContent}>
              <Text style={[styles.typingText, { color: colors.textSecondary }]}>
                Glucy is thinking
              </Text>
              <View style={styles.dotsContainer}>
                <Animated.View
                  style={[
                    styles.typingDot,
                    { backgroundColor: colors.gradient[0] },
                    {
                      opacity: dotAnimation1,
                      transform: [
                        {
                          scale: dotAnimation1.interpolate({
                            inputRange: [0, 1],
                            outputRange: [1, 1.2],
                          }),
                        },
                      ],
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.typingDot,
                    { backgroundColor: colors.gradient[0] },
                    {
                      opacity: dotAnimation2,
                      transform: [
                        {
                          scale: dotAnimation2.interpolate({
                            inputRange: [0, 1],
                            outputRange: [1, 1.2],
                          }),
                        },
                      ],
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.typingDot,
                    { backgroundColor: colors.gradient[0] },
                    {
                      opacity: dotAnimation3,
                      transform: [
                        {
                          scale: dotAnimation3.interpolate({
                            inputRange: [0, 1],
                            outputRange: [1, 1.2],
                          }),
                        },
                      ],
                    },
                  ]}
                />
              </View>
            </View>
          </ThemedCard>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ThemedHeader
        title=""
        leftContent={
          <View style={styles.logoContainer}>
            <Image
              source={
                isDark
                  ? require('../../assets/images/noBgBlack.png')
                  : require('../../assets/images/noBgWhite.png')
              }
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
        }
        rightContent={<GlucoseDisplay glucose={currentGlucose} />}
        style={styles.header}
      />

      <KeyboardAvoidingView
        style={[styles.chatContainer, { maxWidth: width > 768 ? 768 : '100%', alignSelf: 'center' }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={item => item.id}
          renderItem={({ item }) => <ChatMessage message={item} />}
          style={styles.messagesList}
          contentContainerStyle={styles.messagesContainer}
          showsVerticalScrollIndicator={false}
        />
        
        {renderTypingIndicator()}
        
        <ThemedCard style={styles.inputContainer} padding={12} variant="flat">
          {attachedImage && (
            <View style={[styles.imagePreviewContainer, { backgroundColor: colors.background, borderColor: colors.border }]}> 
              <Image source={{ uri: attachedImage.uri }} style={styles.imagePreview} />
              <TouchableOpacity style={styles.removeImageButton} onPress={clearAttachedImage}>
                <X size={16} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={[styles.imagePreviewText, { color: colors.textSecondary }]}>
                Food photo attached - send to analyze
              </Text>
            </View>
          )}
          <View style={styles.inputRow}>
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder="Tell Glucy about your day..."
              placeholderTextColor={colors.textSecondary}
              multiline
              maxLength={500}
              style={[styles.textInput, { color: colors.text, textAlignVertical: 'center', paddingVertical: 10 }]}
            />
            
            <VoiceRecorder
              isRecording={isRecording}
              onStart={() => setIsRecording(true)}
              onStop={(text) => {
                setIsRecording(false);
                if (text) setInputText(text);
              }}
            />
            
            <TouchableOpacity 
              style={styles.cameraButton}
              onPress={() => setShowFoodScannerModal(true)}
            >
              <Camera size={20} color={colors.gradient[0]} />
            </TouchableOpacity>
            
            <TouchableOpacity
              onPress={() => sendMessage(inputText)}
              disabled={(!inputText.trim() && !attachedImage) || isLoading}
              style={[
                styles.sendButton,
                (!inputText.trim() && !attachedImage) && styles.sendButtonDisabled
              ]}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={colors.gradient as [string, string, ...string[]]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.sendButtonGradient}
              >
                <Send size={20} color="#FFFFFF" />
              </LinearGradient>
            </TouchableOpacity>
          </View> 
        </ThemedCard>
      </KeyboardAvoidingView>

      <FoodScannerModal
        visible={showFoodScannerModal}
        onClose={() => setShowFoodScannerModal(false)}
        onImageCaptured={handleImageCaptured}
      />

      {pendingLogs && (
        <AutoLogConfirmation
          data={pendingLogs}
          onConfirm={confirmLogs}
          onDismiss={dismissLogs}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 20,
    paddingBottom: 16,
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'flex-start',
    width: '100%',
    height: 65,
  },
  logo: {
    height: 65,
    width: '100%',
  },
  headerRight: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
  },
  chatContainer: {
    flex: 1,
    width: '100%',
  },
  messagesList: {
    flex: 1,
  },
  messagesContainer: {
    padding: 16,
    paddingBottom: 8,
  },
  loadingContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    overflow: 'hidden', // Prevent layout shifts during transitions
  },
  typingIndicator: {
    alignSelf: 'flex-start',
  },
  typingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typingText: {
    fontStyle: 'italic',
    fontSize: 14,
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 3,
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  inputContainer: {
    position: 'relative',
    minHeight: 60, // Ensure consistent minimum height
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48, // Prevent height fluctuations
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
    overflow: 'hidden',
  },
  sendButtonGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  imagePreviewContainer: {
    position: 'relative',
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: 120,
    borderRadius: 12,
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 12,
    padding: 4,
  },
  imagePreviewText: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    fontSize: 12,
    fontWeight: '500',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    color: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  cameraButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 20,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
});