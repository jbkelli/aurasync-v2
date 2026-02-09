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
    startAdvertising,
    stopAdvertising,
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
  const isInitializing = useRef(false);
  const hasAutoStarted = useRef(false);
  const handleChirpDetectedRef = useRef<() => void>();

  /**
   * Initialize both BLE and Audio systems
   */
  const initializeSystem = useCallback(async () => {
    console.log('🚀 Initializing AuraSync system...');

    try {
      console.log('🔵 Step 1: Initialize BLE...');
      const bleResult = await initializeBLE();
      console.log('🔵 BLE Result:', bleResult);
      
      // Add delay between initializations
      await new Promise(resolve => setTimeout(resolve, 500));
      
      console.log('🎵 Step 2: Initialize Audio...');
      const audioResult = await initializeAudio();
      console.log('🎵 Audio Result:', audioResult);

      if (bleResult && audioResult) {
        console.log('✅ System fully initialized');
        return true;
      } else {
        console.warn('⚠️ System initialization incomplete:');
        console.warn('   - BLE:', bleResult ? '✅' : '❌');
        console.warn('   - Audio:', audioResult ? '✅' : '❌');
        return false;
      }
    } catch (error) {
      console.error('❌ System initialization error:', error);
      console.error('   Error details:', JSON.stringify(error, null, 2));
      return false;
    }
  }, [initializeBLE, initializeAudio]);

  /**
   * Start the complete discovery system
   * - BLE advertising (so we're discoverable)
   * - BLE scanning
   * - Audio chirp transmission
   * - Audio chirp listening
   */
  const startDiscovery = useCallback(async () => {
    if (!isBluetoothReady || !isAudioReady) {
      console.warn('⚠️ System not ready for discovery');
      return false;
    }

    try {
      console.log('🔄 Starting discovery system components...');
      
      // Start advertising ourselves
      const myDeviceName = 'AuraSync Device'; // TODO: Get from store
      console.log('📡 Starting advertising...');
      await startAdvertising(myDeviceName);
      
      // Small delay between operations for stability
      await new Promise(resolve => setTimeout(resolve, 300));

      // Start BLE scanning
      console.log('🔍 Starting BLE scan...');
      await startScan();
      
      await new Promise(resolve => setTimeout(resolve, 300));

      // Start transmitting chirps (so others can verify us)
      console.log('🎵 Starting audio transmission...');
      await startTransmitting();
      
      await new Promise(resolve => setTimeout(resolve, 300));

      // Start listening for chirps (to verify others)
      console.log('👂 Starting audio listening...');
      await startListening(() => {
        handleChirpDetectedRef.current?.();
      });

      console.log('✅ Discovery system fully active');
      return true;
    } catch (error) {
      console.error('❌ Error starting discovery:', error);
      return false;
    }
  }, [isBluetoothReady, isAudioReady, startAdvertising, startScan, startTransmitting, startListening]);

  /**
   * Stop the discovery system
   */
  const stopDiscovery = useCallback(async () => {
    await stopAdvertising();
    stopScan();
    await stopTransmitting();
    await stopListening();
    console.log('🛑 Discovery system stopped');
  }, [stopAdvertising, stopScan, stopTransmitting, stopListening]);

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

  // Update ref to always have current version
  useEffect(() => {
    handleChirpDetectedRef.current = handleChirpDetected;
  }, [handleChirpDetected]);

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
    if (isBluetoothReady && isAudioReady && !isScanning && !isListening && !hasAutoStarted.current) {
      console.log('🎯 Auto-start conditions met');
      console.log('   - Bluetooth ready:', isBluetoothReady);
      console.log('   - Audio ready:', isAudioReady);
      console.log('   - Not scanning:', !isScanning);
      console.log('   - Not listening:', !isListening);
      
      hasAutoStarted.current = true;
      // Very long delay to ensure full stability
      const timer = setTimeout(() => {
        console.log('🚀 Launching discovery system after stabilization delay');
        startDiscovery().catch(error => {
          console.error('❌ Auto-start discovery failed:', error);
          console.error('   Error details:', JSON.stringify(error, null, 2));
          // Don't retry - require manual restart
          console.warn('⚠️ Auto-discovery disabled after failure');
        });
      }, 8000); // Wait 8 seconds

      return () => {
        console.log('🧹 Cleaning up auto-start timer');
        clearTimeout(timer);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBluetoothReady, isAudioReady, isScanning, isListening]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      stopDiscovery();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
