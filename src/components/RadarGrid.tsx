import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Circle, Line, G, Defs, RadialGradient, Stop } from 'react-native-svg';
import { colors } from '../theme/colors';

interface RadarGridProps {
  size?: number;
}

/**
 * RadarGrid Component
 * Renders the circular radar visualization with concentric rings and radial lines
 */
export const RadarGrid: React.FC<RadarGridProps> = ({ size = 300 }) => {
  const [rotation, setRotation] = useState(0);
  const center = size / 2;
  const rings = [0.25, 0.5, 0.75, 1.0]; // Relative radii
  const rayCount = 12; // Number of radial lines
  
  // Animated rotation effect for the pulse
  useEffect(() => {
    const interval = setInterval(() => {
      setRotation((prev) => (prev + 1) % 360);
    }, 50);
    
    return () => clearInterval(interval);
  }, []);
  
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Defs>
          {/* Radial gradient for pulse effect */}
          <RadialGradient id="pulse" cx="50%" cy="50%">
            <Stop offset="0%" stopColor={colors.radarPulse} stopOpacity="0.8" />
            <Stop offset="100%" stopColor={colors.radarPulse} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        
        <G>
          {/* Concentric circles */}
          {rings.map((radius, index) => (
            <Circle
              key={`ring-${index}`}
              cx={center}
              cy={center}
              r={center * radius}
              fill="none"
              stroke={colors.radarGrid}
              strokeWidth={1}
              opacity={0.3}
            />
          ))}
          
          {/* Radial lines */}
          {Array.from({ length: rayCount }).map((_, index) => {
            const angle = (index * 360) / rayCount;
            const radians = (angle * Math.PI) / 180;
            const x2 = center + center * Math.cos(radians);
            const y2 = center + center * Math.sin(radians);
            
            return (
              <Line
                key={`ray-${index}`}
                x1={center}
                y1={center}
                x2={x2}
                y2={y2}
                stroke={colors.radarGrid}
                strokeWidth={1}
                opacity={0.2}
              />
            );
          })}
          
          {/* Animated scanning pulse */}
          <G rotation={rotation} origin={`${center}, ${center}`}>
            <Line
              x1={center}
              y1={center}
              x2={center + center}
              y2={center}
              stroke={colors.radarCenter}
              strokeWidth={2}
              opacity={0.6}
            />
          </G>
          
          {/* Center dot (Me) */}
          <Circle
            cx={center}
            cy={center}
            r={8}
            fill={colors.radarCenter}
            opacity={1}
          />
          <Circle
            cx={center}
            cy={center}
            r={12}
            fill="none"
            stroke={colors.radarCenter}
            strokeWidth={2}
            opacity={0.5}
          />
        </G>
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
