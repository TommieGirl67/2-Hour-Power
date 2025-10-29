import React, { useState } from 'react';
import { TextInput, TextInputProps, StyleSheet, View, ViewStyle, TextStyle } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

interface ThemedTextInputProps extends TextInputProps {
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  variant?: 'default' | 'outlined' | 'filled';
  size?: 'small' | 'medium' | 'large';
  error?: boolean;
}

export const ThemedTextInput: React.FC<ThemedTextInputProps> = ({
  containerStyle,
  inputStyle,
  variant = 'default',
  size = 'medium',
  error = false,
  onFocus,
  onBlur,
  renderPlaceholder,
  ...props
}) => {
  const { colors } = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  const handleFocus = (e: any) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  const getContainerStyle = () => {
    const baseStyle = {
      borderRadius: 12,
      borderWidth: 1,
      backgroundColor: colors.surface,
    };

    const sizeStyles = {
      small: { paddingHorizontal: 12, paddingVertical: 8 }, // space-md, space-sm
      medium: { paddingHorizontal: 16, paddingVertical: 12 }, // space-lg, space-md
      large: { paddingHorizontal: 20, paddingVertical: 16 }, // space-xl, space-lg
    };

    const variantStyles = {
      default: {
        borderColor: error ? '#FF6B6B' : isFocused ? colors.gradient[0] : colors.border,
        backgroundColor: colors.surface,
      },
      outlined: {
        borderColor: error ? '#FF6B6B' : isFocused ? colors.gradient[0] : colors.border,
        backgroundColor: 'transparent',
      },
      filled: {
        borderColor: 'transparent',
        backgroundColor: error ? '#FFF5F5' : colors.background,
      },
    };

    const focusStyle = isFocused ? {
      shadowColor: colors.gradient[0],
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 2,
    } : {};

    return [
      baseStyle,
      sizeStyles[size],
      variantStyles[variant],
      focusStyle,
      containerStyle,
    ];
  };

  const getInputStyle = () => {
    const baseStyle = {
      fontSize: 16,
      color: colors.text,
      flex: 1,
    };

    const sizeStyles = {
      small: { fontSize: 14 },
      medium: { fontSize: 16 },
      large: { fontSize: 18 },
    };

    return [
      baseStyle,
      sizeStyles[size],
      inputStyle,
    ];
  };

  return (
    <View style={getContainerStyle()}>
      <TextInput
        {...props}
        style={getInputStyle()}
        placeholderTextColor={colors.textSecondary}
        onFocus={handleFocus}
        onBlur={handleBlur}
      />
    </View>
  );
};