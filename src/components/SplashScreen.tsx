import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { colors } from '../theme/colors';
import Svg, { Defs, LinearGradient, Stop, Path, Circle } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

export const SplashScreen = () => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    // Fade in
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();

    // Slide up
    Animated.spring(slideAnim, {
      toValue: 0,
      tension: 20,
      friction: 7,
      useNativeDriver: true,
    }).start();

    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <View style={styles.container}>
      {/* Background gradient effect */}
      <View style={styles.gradientTop} />
      <View style={styles.gradientBottom} />

      {/* Infinity logo */}
      <Animated.View
        style={[
          styles.logoContainer,
          {
            opacity: fadeAnim,
            transform: [
              { translateY: slideAnim },
              { scale: pulseAnim },
            ],
          },
        ]}
      >
        <Svg width={200} height={100} viewBox="0 0 200 100">
          <Defs>
            <LinearGradient id="infinityGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={colors.connected} />
              <Stop offset="50%" stopColor={colors.accent} />
              <Stop offset="100%" stopColor={colors.connected} />
            </LinearGradient>
          </Defs>
          
          {/* Infinity symbol */}
          <Path
            d="M 30 50 C 30 35 20 30 15 30 C 10 30 5 35 5 50 C 5 65 10 70 15 70 C 20 70 30 65 30 50
               M 170 50 C 170 35 180 30 185 30 C 190 30 195 35 195 50 C 195 65 190 70 185 70 C 180 70 170 65 170 50
               M 30 50 C 60 45 140 45 170 50
               M 30 50 C 60 55 140 55 170 50"
            fill="none"
            stroke="url(#infinityGradient)"
            strokeWidth="8"
            strokeLinecap="round"
          />
          
          {/* Glowing dots at A and S positions */}
          <Circle cx="15" cy="50" r="4" fill={colors.connected} opacity="0.8" />
          <Circle cx="185" cy="50" r="4" fill={colors.accent} opacity="0.8" />
        </Svg>
      </Animated.View>

      {/* App name with custom styling */}
      <Animated.View
        style={[
          styles.textContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <Text style={styles.appName}>
          <Text style={styles.auraText}>Aura</Text>
          <Text style={styles.syncText}>Sync</Text>
        </Text>
        <Text style={styles.tagline}>Connect Beyond Boundaries</Text>
      </Animated.View>

      {/* Animated loading indicator */}
      <Animated.View
        style={[
          styles.loadingContainer,
          {
            opacity: fadeAnim,
          },
        ]}
      >
        <View style={styles.loadingBar}>
          <Animated.View
            style={[
              styles.loadingProgress,
              {
                transform: [{ scaleX: pulseAnim }],
              },
            ]}
          />
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradientTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: height * 0.3,
    backgroundColor: colors.accent,
    opacity: 0.1,
    borderBottomLeftRadius: height * 0.3,
    borderBottomRightRadius: height * 0.3,
  },
  gradientBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: height * 0.3,
    backgroundColor: colors.connected,
    opacity: 0.1,
    borderTopLeftRadius: height * 0.3,
    borderTopRightRadius: height * 0.3,
  },
  logoContainer: {
    marginBottom: 40,
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  appName: {
    fontSize: 56,
    fontWeight: '900',
    letterSpacing: -2,
    marginBottom: 8,
  },
  auraText: {
    color: colors.connected,
    textShadowColor: colors.connected,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  syncText: {
    color: colors.accent,
    textShadowColor: colors.accent,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  tagline: {
    fontSize: 16,
    color: colors.textSecondary,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  loadingContainer: {
    width: width * 0.6,
    alignItems: 'center',
  },
  loadingBar: {
    width: '100%',
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  loadingProgress: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 2,
  },
});
