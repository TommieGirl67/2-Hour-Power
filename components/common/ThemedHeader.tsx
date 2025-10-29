import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle, TextStyle, ColorValue } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../contexts/ThemeContext';

interface ThemedHeaderProps {
  title: string;
  leftContent?: React.ReactNode;
  rightContent?: React.ReactNode;
  gradientColors?: [ColorValue, ColorValue, ...ColorValue[]];
  style?: ViewStyle;
  titleStyle?: TextStyle;
}

export const ThemedHeader: React.FC<ThemedHeaderProps> = ({
  title,
  leftContent,
  rightContent,
  gradientColors,
  style,
  titleStyle,
}) => {
  const { colors } = useTheme();
  const headerGradient = gradientColors || (colors.gradient as [ColorValue, ColorValue, ...ColorValue[]]);

  return (
    <LinearGradient
      colors={headerGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.header, style]}
    >
      <View style={styles.headerContent}>
        <View style={styles.leftContainer}>
          {leftContent}
        </View>
        <Text style={[styles.headerTitle, titleStyle]}>{title}</Text>
        <View style={styles.rightContainer}>
          {rightContent}
        </View>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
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
  leftContainer: {
    flex: 1,
    maxWidth: 150,
    alignItems: 'flex-start',
  },
  rightContainer: {
    flex: 1,
    maxWidth: 150,
    alignItems: 'flex-end',
  },
  headerTitle: {
    flex: 1,
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
});