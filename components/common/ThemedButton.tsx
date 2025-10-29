import React from 'react';
import { TouchableOpacity, TouchableOpacityProps, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../contexts/ThemeContext';

interface ThemedButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  fullWidth?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  buttonStyle?: ViewStyle;
  textStyle?: TextStyle;
}

export const ThemedButton: React.FC<ThemedButtonProps> = ({
  title,
  variant = 'primary',
  size = 'medium',
  fullWidth = false,
  loading = false,
  icon,
  iconPosition = 'left',
  buttonStyle,
  textStyle,
  disabled,
  children,
  ...props
}) => {
  const { colors } = useTheme();
  const isIconOnly = !!icon && (!title || title.trim().length === 0);

  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          paddingHorizontal: 12, // space-md
          paddingVertical: 8,    // space-sm
          fontSize: 14,
        };
      case 'large':
        return {
          paddingHorizontal: 24, // space-xxl
          paddingVertical: 16,   // space-lg
          fontSize: 18,
        };
      default: // medium
        return {
          paddingHorizontal: 20, // space-xl
          paddingVertical: 12,   // space-md
          fontSize: 16,
        };
    }
  };

  const sizeStyles = getSizeStyles();

  const getButtonStyle = () => {
    const baseStyle = {
      borderRadius: 12,
      alignItems: 'center' as const, // Consistent border radius
      justifyContent: 'center' as const,
      flexDirection: 'row' as const,
      paddingHorizontal: isIconOnly ? 0 : sizeStyles.paddingHorizontal,
      paddingVertical: isIconOnly ? 0 : sizeStyles.paddingVertical,
      opacity: disabled || loading ? 0.6 : 1,
    };

    const widthStyle = fullWidth ? { width: '100%' } : {};

    const variantStyles = {
      primary: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
      },
      secondary: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
      },
      outline: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: colors.gradient[0],
      },
      ghost: {
        backgroundColor: 'transparent',
      },
    };

    return [
      baseStyle,
      widthStyle,
      variantStyles[variant],
      buttonStyle,
    ];
  };

  const getTextStyle = () => {
    const baseStyle = {
      fontSize: sizeStyles.fontSize,
      fontWeight: '600' as const,
      textAlign: 'center' as const,
    };

    const variantStyles = {
      primary: { color: '#FFFFFF' },
      secondary: { color: colors.text },
      outline: { color: colors.gradient[0] },
      ghost: { color: colors.gradient[0] },
    };

    return [
      baseStyle,
      variantStyles[variant],
      textStyle,
    ];
  };

  const renderContent = () => {
    if (isIconOnly) {
      return <>{icon}</>;
    }
    const textElement = (
      <Text style={getTextStyle()}>
        {loading ? 'Loading...' : title}
      </Text>
    );

    if (!icon) {
      return textElement;
    }

    return (
      <>
        {iconPosition === 'left' && icon}
        {iconPosition === 'left' && <Text style={{ width: 8 }} />}
        {textElement}
        {iconPosition === 'right' && <Text style={{ width: 8 }} />}
        {iconPosition === 'right' && icon}
      </>
    );
  };

  if (variant === 'primary') {
    return (
      <TouchableOpacity
        {...props}
        style={[getButtonStyle(), { overflow: 'hidden' }]}
        disabled={disabled || loading}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={colors.gradient as [string, string, ...string[]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            StyleSheet.absoluteFill,
            {
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
            },
          ]}
        >
          {renderContent()}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      {...props}
      style={getButtonStyle()}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {renderContent()}
    </TouchableOpacity>
  );
};