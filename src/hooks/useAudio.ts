import { useEffect, useState, useCallback } from 'react';
import { AudioManager } from '../services/AudioManager';
import { useDeviceStore } from '../store/useDeviceStore';
import { requestAudioPermissions, showPermissionAlert } from '../utils/permissions';

/**
 * useAudio Hook
 * Manages audio chirp transmission and detection for proximity verification
 */
export const useAudio = () => {
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isAudioReady, setIsAudioReady] = useState(false);
  
  const { setAudioEnabled } = useDeviceStore();

  /**
   * Initialize audio system
   */
  const initializeAudio = useCallback(async () => {
    console.log('🎵 Initializing audio system...');
    try {
      // Request microphone permission
      console.log('🎵 Requesting audio permissions...');
      const permissionResult = await requestAudioPermissions();
      
      if (!permissionResult.granted) {
        console.warn('⚠️ Audio permission denied');
        showPermissionAlert(permissionResult.message || 'Microphone permission denied');
        // Still mark as initialized but not ready
        setIsAudioReady(false);
        setAudioEnabled(false);
        return false;
      }

      // Initialize Audio Manager
      console.log('🎵 Initializing AudioManager...');
      const initialized = await AudioManager.initialize();
      
      if (initialized) {
        setIsAudioReady(true);
        setAudioEnabled(true);
        console.log('✅ Audio initialized successfully');
        return true;
      } else {
        console.error('❌ Audio initialization failed');
        setIsAudioReady(false);
        setAudioEnabled(false);
        return false;
      }
    } catch (error) {
      console.error('❌ Audio init error:', error);
      console.error('   Error details:', JSON.stringify(error, null, 2));
      setIsAudioReady(false);
      setAudioEnabled(false);
      return false;
    }
  }, [setAudioEnabled]);

  /**
   * Start transmitting chirps
   */
  const startTransmitting = useCallback(async () => {
    if (!isAudioReady) {
      console.warn('⚠️ Audio not ready');
      return;
    }

    if (isTransmitting) {
      console.warn('⚠️ Already transmitting');
      return;
    }

    await AudioManager.startTransmitting();
    setIsTransmitting(true);
    console.log('📡 Chirp transmission started');
  }, [isAudioReady, isTransmitting]);

  /**
   * Stop transmitting chirps
   */
  const stopTransmitting = useCallback(async () => {
    await AudioManager.stopTransmitting();
    setIsTransmitting(false);
    console.log('🔇 Chirp transmission stopped');
  }, []);

  /**
   * Start listening for chirps
   */
  const startListening = useCallback(async (onChirpDetected: () => void) => {
    if (!isAudioReady) {
      console.warn('⚠️ Audio not ready');
      return;
    }

    if (isListening) {
      console.warn('⚠️ Already listening');
      return;
    }

    await AudioManager.startListening(onChirpDetected);
    setIsListening(true);
    console.log('👂 Chirp listening started');
  }, [isAudioReady, isListening]);

  /**
   * Stop listening for chirps
   */
  const stopListening = useCallback(async () => {
    await AudioManager.stopListening();
    setIsListening(false);
    console.log('🔇 Chirp listening stopped');
  }, []);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (isTransmitting || isListening) {
        AudioManager.cleanup();
      }
    };
  }, [isTransmitting, isListening]);

  return {
    isAudioReady,
    isTransmitting,
    isListening,
    initializeAudio,
    startTransmitting,
    stopTransmitting,
    startListening,
    stopListening,
  };
};
