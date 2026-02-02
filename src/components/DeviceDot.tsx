import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Device, ConnectionStatus } from '../types/device.types';
import { colors } from '../theme/colors';

interface DeviceDotProps {
  device: Device;
  radarSize: number;
  onPress?: (device: Device) => void;
}

/**
 * DeviceDot Component
 * Renders an individual device on the radar
 * Position is calculated from distance (RSSI) and angle
 */
export const DeviceDot: React.FC<DeviceDotProps> = ({ device, radarSize, onPress }) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const center = radarSize / 2;
  
  // Status color mapping
  const getStatusColor = (status: ConnectionStatus): string => {
    switch (status) {
      case 'nearby':
        return colors.nearby;
      case 'connecting':
        return colors.connecting;
      case 'connected':
        return colors.connected;
      default:
        return colors.nearby;
    }
  };
  
  // Pulse animation for connecting devices
  useEffect(() => {
    if (device.status === 'connecting') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.5,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [device.status]);
  
  // Calculate position on radar
  // Distance from RSSI: simplified formula (can be tuned)
  // RSSI typically ranges from -100 (far) to -40 (near)
  const normalizedDistance = device.distance 
    ? Math.min(device.distance / 10, 1) // Normalize to 0-1 (assuming 10m max)
    : Math.abs(device.rssi + 40) / 60; // Fallback to RSSI-based calculation
  
  const radius = normalizedDistance * (center - 20); // Leave margin
  const angleRadians = ((device.angle || 0) * Math.PI) / 180;
  
  const x = center + radius * Math.cos(angleRadians);
  const y = center + radius * Math.sin(angleRadians);
  
  const statusColor = getStatusColor(device.status);
  
  return (
    <Animated.View
      style={[
        styles.dotContainer,
        {
          left: x - 10,
          top: y - 10,
          transform: [{ scale: pulseAnim }],
        },
      ]}
    >
      <TouchableOpacity
        onPress={() => onPress?.(device)}
        activeOpacity={0.7}
      >
        <View style={[styles.dot, { backgroundColor: statusColor }]}>
          {/* Outer ring for connected devices */}
          {device.status === 'connected' && (
            <View style={[styles.ring, { borderColor: statusColor }]} />
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  dotContainer: {
    position: 'absolute',
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 5,
  },
  ring: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    top: -4,
    left: -4,
    opacity: 0.6,
  },
});
