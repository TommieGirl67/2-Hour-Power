import React from 'react';
import { TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Mic, MicOff } from 'lucide-react-native';

interface VoiceRecorderProps {
  isRecording: boolean;
  onStart: () => void;
  onStop: (text?: string) => void;
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
  isRecording,
  onStart,
  onStop,
}) => {
  const handlePress = () => {
    if (Platform.OS === 'web') {
      // Web platform doesn't support voice recording
      return;
    }

    if (isRecording) {
      // Simulate voice recognition result
      onStop("I just had lunch with 45 grams of carbs");
    } else {
      onStart();
    }
  };

  return (
    <TouchableOpacity 
      style={[
        styles.button,
        isRecording && styles.recordingButton
      ]}
      onPress={handlePress}
    >
      {isRecording ? (
        <MicOff size={20} color="#FFFFFF" />
      ) : (
        <Mic size={20} color="#FFFFFF" />
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#6C757D',
    borderRadius: 20,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordingButton: {
    backgroundColor: '#FF6B6B',
  },
});