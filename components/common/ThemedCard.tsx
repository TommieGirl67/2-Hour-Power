import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

interface ThemedCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: number;
  variant?: 'default' | 'flat' | 'elevated';
}

const ThemedCard: React.FC<ThemedCardProps> = ({
  children,
  style,
  padding = 20,
  variant = 'elevated',
}) => {
  const { colors } = useTheme();

  const cardStyles: ViewStyle[] = [
    styles.baseCard,
    {
      backgroundColor: colors.surface,
      borderRadius: 16, // Consistent border radius
      padding: padding,
    },
  ];

  if (variant === 'elevated') {
    cardStyles.push({
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 8,
    });
  } else if (variant === 'flat') {
    cardStyles.push({
      borderWidth: 1,
      borderColor: colors.border,
    });
  }

  cardStyles.push(style);

  return (
    <View style={cardStyles}>
      {children}
    </View>
  );
};

export default ThemedCard;

const styles = StyleSheet.create({
  baseCard: {
    // Base styles applied to all variants
  },
});