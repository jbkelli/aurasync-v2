import { useEffect, useState, useCallback } from 'react';
import { BLEManager } from '../services/BLEManager';
import { useDeviceStore } from '../store/useDeviceStore';
import { requestBluetoothPermissions, showPermissionAlert } from '../utils/permissions';
import { Device } from '../types/device.types';
import { DEVICE_TIMEOUT } from '../utils/constants';

/**
 * useBLE Hook
 * Manages BLE scanning, connections, and device lifecycle
 */
export const useBLE = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [isBluetoothReady, setIsBluetoothReady] = useState(false);
  
  const {
    addOrUpdateDevice,
    cleanupStaleDevices,
    setBLEEnabled,
    setScanning,
  } = useDeviceStore();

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
      
      if (initialized) {
        setIsBluetoothReady(true);
        setBLEEnabled(true);
        console.log('✅ BLE initialized successfully');
        return true;
      } else {
        console.error('❌ BLE initialization failed');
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
  const startScan = useCallback(() => {
    if (!isBluetoothReady) {
      console.warn('⚠️ Bluetooth not ready');
      return;
    }

    if (isScanning) {
      console.warn('⚠️ Already scanning');
      return;
    }

    setIsScanning(true);
    setScanning(true);

    BLEManager.startScanning(
      (device: Device) => {
        // Update device in store
        addOrUpdateDevice(device);
      },
      (error) => {
        console.error('❌ Scan error:', error);
        setIsScanning(false);
        setScanning(false);
      }
    );

    console.log('🔍 BLE scan started');
  }, [isBluetoothReady, isScanning, addOrUpdateDevice, setScanning]);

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
    connectToDevice,
    disconnectFromDevice,
    sendMessage,
    sendFileChunk,
    setupMessageListener,
    setupFileChunkListener,
  };
};
