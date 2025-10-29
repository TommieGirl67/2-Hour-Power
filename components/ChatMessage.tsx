import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { Bot, User } from 'lucide-react-native';
import ThemedCard from './common/ThemedCard';
import { useTheme } from '../contexts/ThemeContext';

interface ChatMessageProps {
  message: {
    id: string;
    text: string;
    isUser: boolean;
    timestamp: Date;
    image?: string;
  };
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const { colors } = useTheme();

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <View style={[
      styles.container,
      message.isUser ? styles.userContainer : styles.botContainer
    ]}>
      <View style={[
        styles.messageWrapper,
        message.isUser ? styles.userWrapper : styles.botWrapper
      ]}>
      {!message.isUser && (
          <View style={[styles.avatarContainer, { backgroundColor: colors.gradient[0] }]}>
            <Bot size={20} color="#FFFFFF" />
          </View>
        )}
        
        <ThemedCard style={[ // Use ThemedCard for message bubbles
          styles.messageBubble,
          message.isUser ? styles.userBubble : [styles.botBubble, { 
            backgroundColor: colors.surface, 
            borderColor: colors.border 
          }]
        ]}>
          {message.image && (
            <Image source={{ uri: message.image }} style={styles.messageImage} />
          )}
          
          <Text style={[
            styles.messageText,
            message.isUser ? styles.userText : [styles.botText, { color: colors.text }]
          ]}>
            {message.text}
          </Text>
          
          <Text style={[
            styles.timestamp,
            message.isUser ? styles.userTimestamp : [styles.botTimestamp, { color: colors.textSecondary }]
          ]}>
            {formatTime(message.timestamp)}
          </Text> 
        </ThemedCard>

        {message.isUser && (
          <View style={[styles.avatarContainer, styles.userAvatar]}>
            <User size={20} color="#FFFFFF" />
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  userContainer: {
    alignItems: 'flex-end',
  },
  botContainer: {
    alignItems: 'flex-start',
  },
  messageWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    maxWidth: '85%',
    gap: 8,
  },
  userWrapper: {
    flexDirection: 'row-reverse',
  },
  botWrapper: {
    flexDirection: 'row',
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  userAvatar: {
    backgroundColor: '#00B386',
  },
  messageBubble: { // ThemedCard will handle borderRadius, padding, shadow, and background
    maxWidth: '100%',
    // Remove these styles from here as ThemedCard will provide them
    // borderRadius: 20, paddingHorizontal: 16, paddingVertical: 12, shadowColor, shadowOffset, shadowOpacity, shadowRadius, elevation
  },
  userBubble: {
    backgroundColor: '#0066CC',
    borderBottomRightRadius: 6,
  },
  botBubble: {
    borderWidth: 1,
    borderBottomLeftRadius: 6,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  userText: {
    color: '#FFFFFF',
  },
  botText: {},
  timestamp: {
    fontSize: 12,
    marginTop: 4,
  },
  userTimestamp: {
    color: '#FFFFFF',
    opacity: 0.8,
  },
  botTimestamp: {},
  messageImage: {
    width: 200,
    height: 150,
    borderRadius: 12,
    marginBottom: 8,
  },
});