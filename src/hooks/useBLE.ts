import { useEffect, useState, useCallback, useRef } from 'react';
import { BLEManager } from '../services/BLEManager';
import { useDeviceStore } from '../store/useDeviceStore';
import { requestBluetoothPermissions, showPermissionAlert } from '../utils/permissions';
import { Device } from '../types/device.types';
import { DEVICE_TIMEOUT } from '../utils/constants';
import { State } from 'react-native-ble-plx';
import { Alert, Platform, Linking } from 'react-native';

/**
 * useBLE Hook
 * Manages BLE scanning, connections, and device lifecycle
 */
export const useBLE = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [isBluetoothReady, setIsBluetoothReady] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const justEnabledBluetooth = useRef(false);
  const hasShownDialog = useRef(false);
  const previousBluetoothState = useRef<boolean | null>(null);
  
  const {
    addOrUpdateDevice,
    cleanupStaleDevices,
    setBLEEnabled,
    setScanning,
  } = useDeviceStore();

  /**
   * Monitor BLE state changes in real-time
   * Sets up listener after BLE manager is created
   */
  useEffect(() => {
    if (!isInitialized) {
      // Don't set up state listener until BLE is initialized
      return;
    }

    const stateSubscription = BLEManager.onStateChange(async (state) => {
      const isEnabled = state === State.PoweredOn;
      const wasEnabled = previousBluetoothState.current;
      
      console.log(`📡 Bluetooth state changed: ${state} (${isEnabled ? 'enabled' : 'disabled'})`);
      
      // Track if bluetooth just turned on
      if (isEnabled && !isBluetoothReady) {
        justEnabledBluetooth.current = true;
        console.log('✅ Bluetooth just turned on - allowing time to stabilize');
        
        // Give extra time for Bluetooth to fully initialize
        setTimeout(() => {
          console.log('🔓 Bluetooth stabilization period complete');
          justEnabledBluetooth.current = false;
        }, 4000); // 4 second stabilization
      }
      
      // Show dialog only when Bluetooth turns OFF (not during initial startup)
      if (!isEnabled && wasEnabled !== null && wasEnabled === true && !hasShownDialog.current) {
        console.log('⚠️ Bluetooth turned off - showing settings dialog');
        hasShownDialog.current = true;
        showBluetoothSettingsDialog();
        setTimeout(() => {
          hasShownDialog.current = false;
        }, 5000);
      }
      
      previousBluetoothState.current = isEnabled;
      setIsBluetoothReady(isEnabled);
      setBLEEnabled(isEnabled);
    });

    // Cleanup subscription on unmount
    return () => {
      if (stateSubscription) {
        stateSubscription.remove();
      }
    };
  }, [isInitialized, isBluetoothReady, setBLEEnabled]);

  /**
   * Show Bluetooth settings dialog
   */
  const showBluetoothSettingsDialog = () => {
    Alert.alert(
      'Bluetooth Required',
      'AuraSync needs Bluetooth to discover nearby devices. Please enable Bluetooth in your device settings.',
      [
        { 
          text: 'Cancel', 
          style: 'cancel',
          onPress: () => console.log('User cancelled Bluetooth enable')
        },
        {
          text: 'Go to Settings',
          onPress: () => {
            if (Platform.OS === 'ios') {
              // iOS - open Bluetooth settings
              Linking.openURL('App-Prefs:Bluetooth').catch((err) =>
                console.error('Failed to open settings:', err)
              );
            } else {
              // Android - open Bluetooth settings
              Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS').catch((err) =>
                console.error('Failed to open settings:', err)
              );
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  /**
   * Initialize BLE
   */
  const initializeBLE = useCallback(async () => {
    try {
      // Request permissions
      const permissionResult = await requestBluetoothPermissions();
      
      if (!permissionResult.granted) {
        showPermissionAlert(permissionResult.message || 'Bluetooth permission denied');
        return false;
      }

      // Initialize BLE Manager
      const initialized = await BLEManager.initialize();
      
      // Mark as initialized even if Bluetooth is off so state listener can work
      setIsInitialized(true);
      
      if (initialized) {
        setIsBluetoothReady(true);
        setBLEEnabled(true);
        previousBluetoothState.current = true;
        console.log('✅ BLE initialized successfully');
        return true;
      } else {
        // Bluetooth is off, but manager is set up
        setIsBluetoothReady(false);
        setBLEEnabled(false);
        previousBluetoothState.current = false;
        console.log('⚠️ BLE manager initialized but Bluetooth is off');
        console.log('ℹ️  State listener will detect when Bluetooth is enabled');
        // Don't show dialog here - let the user turn on BT naturally
        // Dialog will show if they turn it OFF after it was ON
        return false;
      }
    } catch (error) {
      console.error('❌ BLE init error:', error);
      return false;
    }
  }, [setBLEEnabled]);

  /**
   * Start scanning for devices
   */
  const startScan = useCallback(async () => {
    console.log('🎯 startScan called');
    console.log('   - isBluetoothReady:', isBluetoothReady);
    console.log('   - isScanning:', isScanning);
    console.log('   - isInitialized:', isInitialized);
    
    if (!isInitialized) {
      console.error('❌ BLE not initialized, cannot scan');
      return;
    }
    
    if (!isBluetoothReady) {
      console.warn('⚠️ Bluetooth not ready');
      // Only show dialog if bluetooth wasn't just enabled
      if (!justEnabledBluetooth.current) {
        showBluetoothSettingsDialog();
      }
      return;
    }

    if (isScanning) {
      console.warn('⚠️ Already scanning');
      return;
    }

    console.log('✅ Pre-flight checks passed, initiating scan');
    setIsScanning(true);
    setScanning(true);

    try {
      await BLEManager.startScanning(
        (device: Device) => {
          console.log('📱 Device found:', device.name);
          // Update device in store
          try {
            addOrUpdateDevice(device);
          } catch (storeError) {
            console.error('❌ Error adding device to store:', storeError);
          }
        },
        (error) => {
          console.error('❌ Scan error callback:', error);
          setIsScanning(false);
          setScanning(false);
        }
      );

      console.log('✅ BLE scan initiated successfully');
    } catch (error) {
      console.error('❌ Exception in startScan:', error);
      setIsScanning(false);
      setScanning(false);
    }
  }, [isBluetoothReady, isScanning, isInitialized, addOrUpdateDevice, setScanning]);

  /**
   * Stop scanning
   */
  const stopScan = useCallback(() => {
    BLEManager.stopScanning();
    setIsScanning(false);
    setScanning(false);
    console.log('🛑 BLE scan stopped');
  }, [setScanning]);

  /**
   * Connect to a specific device
   */
  const connectToDevice = useCallback(async (deviceId: string): Promise<boolean> => {
    try {
      const success = await BLEManager.connectToDevice(deviceId);
      return success;
    } catch (error) {
      console.error('❌ Connection error:', error);
      return false;
    }
  }, []);

  /**
   * Disconnect from a device
   */
  const disconnectFromDevice = useCallback(async (deviceId: string): Promise<void> => {
    await BLEManager.disconnectFromDevice(deviceId);
  }, []);

  /**
   * Send message to device
   */
  const sendMessage = useCallback(async (deviceId: string, message: string): Promise<boolean> => {
    return await BLEManager.sendMessage(deviceId, message);
  }, []);

  /**
   * Send file chunk to device
   */
  const sendFileChunk = useCallback(async (deviceId: string, chunk: string): Promise<boolean> => {
    return await BLEManager.sendFileChunk(deviceId, chunk);
  }, []);

  /**
   * Setup message listener for a device
   */
  const setupMessageListener = useCallback(async (
    deviceId: string,
    onMessage: (message: string) => void
  ) => {
    await BLEManager.listenForMessages(deviceId, onMessage);
  }, []);

  /**
   * Setup file chunk listener for a device
   */
  const setupFileChunkListener = useCallback(async (
    deviceId: string,
    onChunk: (chunk: string) => void
  ) => {
    await BLEManager.listenForFileChunks(deviceId, onChunk);
  }, []);

  /**
   * Start advertising this device
   */
  const startAdvertising = useCallback(async (deviceName: string): Promise<boolean> => {
    if (!isBluetoothReady) {
      console.warn('⚠️ Bluetooth not ready');
      return false;
    }

    return await BLEManager.startAdvertising(deviceName);
  }, [isBluetoothReady]);

  /**
   * Stop advertising
   */
  const stopAdvertising = useCallback(async () => {
    await BLEManager.stopAdvertising();
  }, []);

  /**
   * Cleanup stale devices periodically
   */
  useEffect(() => {
    const interval = setInterval(() => {
      cleanupStaleDevices();
    }, DEVICE_TIMEOUT);

    return () => clearInterval(interval);
  }, [cleanupStaleDevices]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (isScanning) {
        stopScan();
      }
    };
  }, [isScanning, stopScan]);

  return {
    isBluetoothReady,
    isScanning,
    initializeBLE,
    startScan,
    stopScan,
    startAdvertising,
    stopAdvertising,
    connectToDevice,
    disconnectFromDevice,
    sendMessage,
    sendFileChunk,
    setupMessageListener,
    setupFileChunkListener,
  };
};
