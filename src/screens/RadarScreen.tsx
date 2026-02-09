import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Dimensions,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { RadarGrid } from '../components/RadarGrid';
import { DeviceDot } from '../components/DeviceDot';
import { useDeviceStore } from '../store/useDeviceStore';
import { useIntegration } from '../hooks/useIntegration';
import { Device } from '../types/device.types';
import { colors, spacing, fontSizes, borderRadius } from '../theme/colors';

const { width, height } = Dimensions.get('window');
const RADAR_SIZE = Math.min(width, height) * 0.8;

interface RadarScreenProps {
  onDeviceSelect?: (device: Device) => void;
}

/**
 * RadarScreen Component
 * Main screen showing the radar visualization with nearby devices
 */
export const RadarScreen: React.FC<RadarScreenProps> = ({ onDeviceSelect }) => {
  const {
    devices,
    isBLEEnabled,
    isAudioEnabled,
    isScanning,
    myDeviceName,
  } = useDeviceStore();

  const {
    isSystemReady,
    isDiscoveryActive,
    initializeSystem,
  } = useIntegration();
  
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [showDeviceModal, setShowDeviceModal] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const hasInitialized = useRef(false);
  
  const deviceList = Array.from(devices.values());

  /**
   * Initialize the system on mount
   */
  useEffect(() => {
    if (hasInitialized.current) return;
    
    const init = async () => {
      hasInitialized.current = true;
      setIsInitializing(true);
      await initializeSystem();
      setIsInitializing(false);
    };

    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  const handleDevicePress = (device: Device) => {
    setSelectedDevice(device);
    setShowDeviceModal(true);
  };

  const handleOpenChat = () => {
    if (selectedDevice && onDeviceSelect) {
      setShowDeviceModal(false);
      onDeviceSelect(selectedDevice);
    }
  };
  
  const getStatusLabel = (status: string): string => {
    switch (status) {
      case 'nearby':
        return '⚪ Nearby';
      case 'connecting':
        return '🟠 Connecting';
      case 'connected':
        return '🟢 Connected';
      default:
        return status;
    }
  };
  
  const nearbyCount = deviceList.filter(d => d.status === 'nearby').length;
  const connectingCount = deviceList.filter(d => d.status === 'connecting').length;
  const connectedCount = deviceList.filter(d => d.status === 'connected').length;
  
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      
      {/* Initialization Loading */}
      {isInitializing && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>Initializing AuraSync...</Text>
        </View>
      )}
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>AuraSync</Text>
        <Text style={styles.subtitle}>
          {myDeviceName || 'My Device'}
        </Text>
      </View>
      
      {/* Status Indicators */}
      <View style={styles.statusBar}>
        <View style={styles.statusItem}>
          <View style={[styles.statusDot, { backgroundColor: colors.nearby }]} />
          <Text style={styles.statusText}>{nearbyCount} Nearby</Text>
        </View>
        <View style={styles.statusItem}>
          <View style={[styles.statusDot, { backgroundColor: colors.connecting }]} />
          <Text style={styles.statusText}>{connectingCount} Connecting</Text>
        </View>
        <View style={styles.statusItem}>
          <View style={[styles.statusDot, { backgroundColor: colors.connected }]} />
          <Text style={styles.statusText}>{connectedCount} Connected</Text>
        </View>
      </View>
      
      {/* Radar Visualization */}
      <View style={styles.radarContainer}>
        <View style={styles.radarWrapper}>
          <RadarGrid size={RADAR_SIZE} />
          {deviceList.map((device) => (
            <DeviceDot
              key={device.id}
              device={device}
              radarSize={RADAR_SIZE}
              onPress={handleDevicePress}
            />
          ))}
        </View>
      </View>
      
      {/* System Status */}
      <View style={styles.systemStatus}>
        <View style={styles.systemRow}>
          <Text style={styles.systemLabel}>System:</Text>
          <Text style={[styles.systemValue, { color: isSystemReady ? colors.success : colors.textMuted }]}>
            {isSystemReady ? 'Ready' : 'Initializing'}
          </Text>
        </View>
        <View style={styles.systemRow}>
          <Text style={styles.systemLabel}>BLE:</Text>
          <Text style={[styles.systemValue, { color: isBLEEnabled ? colors.success : colors.textMuted }]}>
            {isBLEEnabled ? 'Enabled' : 'Disabled'}
          </Text>
        </View>
        <View style={styles.systemRow}>
          <Text style={styles.systemLabel}>Audio:</Text>
          <Text style={[styles.systemValue, { color: isAudioEnabled ? colors.success : colors.textMuted }]}>
            {isAudioEnabled ? 'Active' : 'Inactive'}
          </Text>
        </View>
        <View style={styles.systemRow}>
          <Text style={styles.systemLabel}>Discovery:</Text>
          <Text style={[styles.systemValue, { color: isDiscoveryActive ? colors.success : colors.textMuted }]}>
            {isDiscoveryActive ? 'Active' : 'Idle'}
          </Text>
        </View>
      </View>
      
      {/* Device Detail Modal */}
      <Modal
        visible={showDeviceModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDeviceModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedDevice && (
              <>
                <Text style={styles.modalTitle}>{selectedDevice.name}</Text>
                <View style={styles.modalDivider} />
                
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Status:</Text>
                  <Text style={styles.modalValue}>
                    {getStatusLabel(selectedDevice.status)}
                  </Text>
                </View>
                
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Distance:</Text>
                  <Text style={styles.modalValue}>
                    {selectedDevice.distance?.toFixed(1) || 'N/A'} m
                  </Text>
                </View>
                
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Signal:</Text>
                  <Text style={styles.modalValue}>{selectedDevice.rssi} dBm</Text>
                </View>
                
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>ID:</Text>
                  <Text style={[styles.modalValue, styles.deviceId]}>
                    {selectedDevice.id}
                  </Text>
                </View>
                
                {selectedDevice.status === 'connected' && (
                  <>
                    <TouchableOpacity style={styles.actionButton} onPress={handleOpenChat}>
                      <Text style={styles.actionButtonText}>💬 Open Chat</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.actionButton, styles.secondaryButton]}>
                      <Text style={styles.actionButtonText}>📎 Send File</Text>
                    </TouchableOpacity>
                  </>
                )}
                
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setShowDeviceModal(false)}
                >
                  <Text style={styles.closeButtonText}>Close</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingText: {
    fontSize: fontSizes.md,
    color: colors.textPrimary,
    marginTop: spacing.md,
  },
  header: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  title: {
    fontSize: fontSizes.xxl,
    fontWeight: 'bold',
    color: colors.textPrimary,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.xs,
  },
  statusText: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
  radarContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radarWrapper: {
    position: 'relative',
  },
  systemStatus: {
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  systemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  systemLabel: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
  systemValue: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
  },
  
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.backgroundSecondary,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.xl,
    minHeight: 300,
  },
  modalTitle: {
    fontSize: fontSizes.xl,
    fontWeight: 'bold',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  modalDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  modalLabel: {
    fontSize: fontSizes.md,
    color: colors.textSecondary,
  },
  modalValue: {
    fontSize: fontSizes.md,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  deviceId: {
    fontSize: fontSizes.xs,
    fontFamily: 'monospace',
  },
  actionButton: {
    backgroundColor: colors.accent,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    marginTop: spacing.md,
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: colors.accentDark,
  },
  actionButtonText: {
    fontSize: fontSizes.md,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  closeButton: {
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: fontSizes.md,
    color: colors.textSecondary,
  },
});
