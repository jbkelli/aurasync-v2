import { useEffect, useCallback, useRef } from 'react';
import { useBLE } from './useBLE';
import { useAudio } from './useAudio';
import { useDeviceStore } from '../store/useDeviceStore';

/**
 * useIntegration Hook - "The Brain"
 * 
 * Implements the Dual-Verify system:
 * 1. BLE Scanning detects devices -> Status: "nearby"
 * 2. Audio Chirp detected from specific device -> Status: "connecting"
 * 3. BLE connection established -> Status: "connected"
 * 
 * This hook orchestrates the interaction between BLE and Audio systems
 */
export const useIntegration = () => {
  const {
    isBluetoothReady,
    isScanning,
    initializeBLE,
    startScan,
    stopScan,
    connectToDevice,
    sendMessage,
    sendFileChunk,
    setupMessageListener,
    setupFileChunkListener,
  } = useBLE();

  const {
    isAudioReady,
    isTransmitting,
    isListening,
    initializeAudio,
    startTransmitting,
    stopTransmitting,
    startListening,
    stopListening,
  } = useAudio();

  const {
    devices,
    updateDeviceStatus,
    getDevicesByStatus,
    addMessage,
  } = useDeviceStore();

  const chirpDetectionTimestamps = useRef<Map<string, number>>(new Map());
  const connectionAttempts = useRef<Set<string>>(new Set());

  /**
   * Initialize both BLE and Audio systems
   */
  const initializeSystem = useCallback(async () => {
    console.log('🚀 Initializing AuraSync system...');

    const bleResult = await initializeBLE();
    const audioResult = await initializeAudio();

    if (bleResult && audioResult) {
      console.log('✅ System fully initialized');
      return true;
    } else {
      console.error('❌ System initialization incomplete');
      return false;
    }
  }, [initializeBLE, initializeAudio]);

  /**
   * Start the complete discovery system
   * - BLE scanning
   * - Audio chirp transmission
   * - Audio chirp listening
   */
  const startDiscovery = useCallback(async () => {
    if (!isBluetoothReady || !isAudioReady) {
      console.warn('⚠️ System not ready for discovery');
      return false;
    }

    // Start BLE scanning
    startScan();

    // Start transmitting chirps (so others can verify us)
    await startTransmitting();

    // Start listening for chirps (to verify others)
    await startListening(() => {
      handleChirpDetected();
    });

    console.log('🔍 Discovery system active');
    return true;
  }, [isBluetoothReady, isAudioReady, startScan, startTransmitting, startListening]);

  /**
   * Stop the discovery system
   */
  const stopDiscovery = useCallback(async () => {
    stopScan();
    await stopTransmitting();
    await stopListening();
    console.log('🛑 Discovery system stopped');
  }, [stopScan, stopTransmitting, stopListening]);

  /**
   * Handle chirp detection - THE CORE LOGIC
   * When we hear a chirp, check if we have any "nearby" BLE devices
   * If yes, upgrade them to "connecting" and initiate connection
   */
  const handleChirpDetected = useCallback(() => {
    const now = Date.now();
    console.log('🎵 Chirp detected at', new Date(now).toISOString());

    // Get all nearby devices (BLE detected but not yet verified)
    const nearbyDevices = getDevicesByStatus('nearby');

    if (nearbyDevices.length === 0) {
      console.log('⚠️ Chirp detected but no nearby BLE devices');
      return;
    }

    // For each nearby device, check if we recently detected a chirp
    // In production, we'd match chirp signature to specific device
    // For MVP, we upgrade the closest device (highest RSSI)
    const closestDevice = nearbyDevices.reduce((prev, current) => 
      (current.rssi > prev.rssi) ? current : prev
    );

    // Check if we already tried connecting recently (debounce)
    const lastChirp = chirpDetectionTimestamps.current.get(closestDevice.id);
    if (lastChirp && now - lastChirp < 3000) {
      console.log('⏭️ Skipping - recent chirp from', closestDevice.name);
      return;
    }

    // Record chirp detection
    chirpDetectionTimestamps.current.set(closestDevice.id, now);

    // Upgrade device to "connecting"
    console.log(`🟠 Dual-verify passed for ${closestDevice.name} - Initiating connection`);
    updateDeviceStatus(closestDevice.id, 'connecting');

    // Attempt BLE connection
    attemptConnection(closestDevice.id);

  }, [getDevicesByStatus, updateDeviceStatus]);

  /**
   * Attempt to connect to a device
   */
  const attemptConnection = useCallback(async (deviceId: string) => {
    // Prevent duplicate connection attempts
    if (connectionAttempts.current.has(deviceId)) {
      console.log('⏭️ Connection already in progress for', deviceId);
      return;
    }

    connectionAttempts.current.add(deviceId);

    try {
      const success = await connectToDevice(deviceId);

      if (success) {
        console.log(`🟢 Connected to ${deviceId}`);
        updateDeviceStatus(deviceId, 'connected');

        // Setup message and file listeners
        await setupMessageListener(deviceId, (message) => {
          handleIncomingMessage(deviceId, message);
        });

        await setupFileChunkListener(deviceId, (chunk) => {
          handleIncomingFileChunk(deviceId, chunk);
        });
      } else {
        console.error(`❌ Connection failed for ${deviceId}`);
        // Revert to nearby
        updateDeviceStatus(deviceId, 'nearby');
      }
    } catch (error) {
      console.error('❌ Connection error:', error);
      updateDeviceStatus(deviceId, 'nearby');
    } finally {
      connectionAttempts.current.delete(deviceId);
    }
  }, [connectToDevice, updateDeviceStatus, setupMessageListener, setupFileChunkListener]);

  /**
   * Handle incoming message
   */
  const handleIncomingMessage = useCallback((deviceId: string, messageContent: string) => {
    console.log(`📥 Message from ${deviceId}:`, messageContent);

    const message = {
      id: `msg-${Date.now()}`,
      deviceId,
      content: messageContent,
      timestamp: Date.now(),
      isSent: false,
    };

    addMessage(deviceId, message);
  }, [addMessage]);

  /**
   * Handle incoming file chunk
   */
  const handleIncomingFileChunk = useCallback((deviceId: string, chunk: string) => {
    console.log(`📦 File chunk from ${deviceId}`);
    // File chunk handling will be implemented in Phase 5
  }, []);

  /**
   * Send message to connected device
   */
  const sendMessageToDevice = useCallback(async (deviceId: string, content: string) => {
    const success = await sendMessage(deviceId, content);

    if (success) {
      const message = {
        id: `msg-${Date.now()}`,
        deviceId,
        content,
        timestamp: Date.now(),
        isSent: true,
      };

      addMessage(deviceId, message);
      console.log(`📤 Message sent to ${deviceId}`);
      return true;
    } else {
      console.error(`❌ Failed to send message to ${deviceId}`);
      return false;
    }
  }, [sendMessage, addMessage]);

  /**
   * Auto-start discovery when both systems are ready
   */
  useEffect(() => {
    if (isBluetoothReady && isAudioReady && !isScanning && !isListening) {
      console.log('🎯 Auto-starting discovery...');
      startDiscovery();
    }
  }, [isBluetoothReady, isAudioReady, isScanning, isListening, startDiscovery]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      stopDiscovery();
    };
  }, [stopDiscovery]);

  return {
    isSystemReady: isBluetoothReady && isAudioReady,
    isDiscoveryActive: isScanning && isListening,
    initializeSystem,
    startDiscovery,
    stopDiscovery,
    sendMessageToDevice,
    sendFileChunk,
  };
};
