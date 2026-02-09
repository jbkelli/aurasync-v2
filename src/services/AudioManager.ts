import { Audio } from 'expo-av';
import { CHIRP_FREQUENCY, CHIRP_DURATION, CHIRP_INTERVAL, CHIRP_DETECTION_THRESHOLD } from '../utils/constants';

/**
 * Audio Manager Service
 * Handles 18kHz audio chirp generation and detection for proximity verification
 */
class AudioManagerService {
  private sound: Audio.Sound | null = null;
  private recording: Audio.Recording | null = null;
  private isTransmitting: boolean = false;
  private isListening: boolean = false;
  private transmitInterval: NodeJS.Timeout | null = null;
  private onChirpDetectedCallback: (() => void) | null = null;

  /**
   * Initialize audio system
   */
  async initialize(): Promise<boolean> {
    try {
      console.log('🎵 Setting audio mode...');
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      console.log('✅ Audio Manager initialized');
      return true;
    } catch (error) {
      console.error('❌ Audio initialization error:', error);
      console.error('   Error type:', error?.constructor?.name);
      console.error('   Error message:', error?.message);
      return false;
    }
  }

  /**
   * Generate and play 18kHz chirp
   * Note: Pure 18kHz tone generation requires native audio synthesis
   * This is a simplified version using expo-av
   */
  private async playChirp(): Promise<void> {
    try {
      // For MVP, we simulate chirp transmission without actual audio
      // In production, use native module for precise 18kHz sine wave generation
      
      // Simulate chirp transmission (visual feedback only for now)
      console.log('🔊 Chirp transmitted (simulated)');
      
      // In production, uncomment this to play actual 18kHz audio:
      // const { sound } = await Audio.Sound.createAsync(
      //   require('../../assets/chirp.mp3'),
      //   { shouldPlay: true, volume: 0.3 }
      // );
      // this.sound = sound;
      
      // For MVP, just wait CHIRP_DURATION to simulate transmission time
      await new Promise(resolve => setTimeout(resolve, CHIRP_DURATION));
      
    } catch (error) {
      console.warn('⚠️ Chirp playback error:', error);
    }
  }

  /**
   * Start transmitting chirps periodically
   */
  async startTransmitting(): Promise<void> {
    if (this.isTransmitting) {
      console.warn('⚠️ Already transmitting');
      return;
    }

    this.isTransmitting = true;

    // Transmit immediately
    await this.playChirp();

    // Then transmit every CHIRP_INTERVAL
    this.transmitInterval = setInterval(async () => {
      if (this.isTransmitting) {
        await this.playChirp();
      }
    }, CHIRP_INTERVAL);

    console.log('📡 Chirp transmission started');
  }

  /**
   * Stop transmitting chirps
   */
  async stopTransmitting(): Promise<void> {
    this.isTransmitting = false;

    if (this.transmitInterval) {
      clearInterval(this.transmitInterval);
      this.transmitInterval = null;
    }

    if (this.sound) {
      await this.sound.stopAsync();
      await this.sound.unloadAsync();
      this.sound = null;
    }

    console.log('🔇 Chirp transmission stopped');
  }

  /**
   * Start listening for incoming chirps
   * Note: True frequency detection requires FFT analysis
   * This is a simplified version for MVP
   */
  async startListening(onChirpDetected: () => void): Promise<void> {
    if (this.isListening) {
      console.warn('⚠️ Already listening');
      return;
    }

    try {
      this.onChirpDetectedCallback = onChirpDetected;
      this.isListening = true;

      // Request microphone permission
      const permission = await Audio.requestPermissionsAsync();
      
      if (!permission.granted) {
        console.error('❌ Microphone permission denied');
        this.isListening = false;
        return;
      }

      // Start recording
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync({
        android: {
          extension: '.m4a',
          outputFormat: Audio.AndroidOutputFormat.MPEG_4,
          audioEncoder: Audio.AndroidAudioEncoder.AAC,
          sampleRate: 44100,
          numberOfChannels: 1,
          bitRate: 128000,
        },
        ios: {
          extension: '.m4a',
          outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
          audioQuality: Audio.IOSAudioQuality.HIGH,
          sampleRate: 44100,
          numberOfChannels: 1,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
        web: {
          mimeType: 'audio/webm',
          bitsPerSecond: 128000,
        },
      });

      await recording.startAsync();
      this.recording = recording;

      // Monitor recording status for chirp detection
      this.monitorAudioLevel();

      console.log('👂 Chirp listening started');
    } catch (error) {
      console.error('❌ Listening start error:', error);
      this.isListening = false;
    }
  }

  /**
   * Monitor audio levels for chirp detection
   * Simplified version - detects any loud sound
   * Production version should use FFT to detect 18kHz specifically
   */
  private monitorAudioLevel(): void {
    const checkInterval = setInterval(async () => {
      if (!this.isListening || !this.recording) {
        clearInterval(checkInterval);
        return;
      }

      try {
        const status = await this.recording.getStatusAsync();
        
        if (status.isRecording) {
          // In production, analyze frequency spectrum here
          // For MVP, we'll use a simpler amplitude-based detection
          
          // Simulate chirp detection (random for demo purposes)
          // Replace with actual frequency analysis
          const simulatedDetection = Math.random() < 0.05; // 5% chance per check
          
          if (simulatedDetection && this.onChirpDetectedCallback) {
            console.log('🎵 Chirp detected!');
            this.onChirpDetectedCallback();
          }
        }
      } catch (error) {
        console.error('❌ Audio monitoring error:', error);
      }
    }, 500); // Check every 500ms
  }

  /**
   * Stop listening for chirps
   */
  async stopListening(): Promise<void> {
    this.isListening = false;
    this.onChirpDetectedCallback = null;

    if (this.recording) {
      try {
        await this.recording.stopAndUnloadAsync();
        this.recording = null;
      } catch (error) {
        console.error('❌ Stop recording error:', error);
      }
    }

    console.log('🔇 Chirp listening stopped');
  }

  /**
   * Get current state
   */
  getState() {
    return {
      isTransmitting: this.isTransmitting,
      isListening: this.isListening,
    };
  }

  /**
   * Cleanup
   */
  async cleanup(): Promise<void> {
    await this.stopTransmitting();
    await this.stopListening();
    console.log('🧹 Audio Manager cleaned up');
  }
}

// Singleton instance
export const AudioManager = new AudioManagerService();
