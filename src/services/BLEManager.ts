import { BleManager, Device as BLEDevice, State, Characteristic } from 'react-native-ble-plx';
import { Platform } from 'react-native';
import {
  AURASYNC_SERVICE_UUID,
  MESSAGE_CHARACTERISTIC_UUID,
  FILE_CHARACTERISTIC_UUID,
} from '../utils/constants';
import { Device } from '../types/device.types';

/**
 * BLE Manager Service
 * Handles Bluetooth Low Energy operations: scanning, advertising, connections, and data transfer
 */
class BLEManagerService {
  private manager: BleManager;
  private isInitialized: boolean = false;
  private scanListener: any = null;
  private stateListener: any = null;

  constructor() {
    this.manager = new BleManager();
  }

  /**
   * Initialize BLE Manager and set up state listener
   */
  async initialize(): Promise<boolean> {
    if (this.isInitialized) {
      return true;
    }

    try {
      // Check BLE state
      const state = await this.manager.state();
      
      if (state === State.PoweredOn) {
        this.isInitialized = true;
        console.log('✅ BLE Manager initialized');
        return true;
      } else {
        console.warn('⚠️ Bluetooth is not powered on:', state);
        return false;
      }
    } catch (error) {
      console.error('❌ BLE initialization error:', error);
      return false;
    }
  }

  /**
   * Monitor BLE state changes
   */
  onStateChange(callback: (state: State) => void) {
    this.stateListener = this.manager.onStateChange((state) => {
      console.log('BLE State changed:', state);
      callback(state);
    }, true);
  }

  /**
   * Start scanning for AuraSync devices
   */
  startScanning(
    onDeviceFound: (device: Device) => void,
    onError?: (error: any) => void
  ) {
    if (!this.isInitialized) {
      console.error('❌ BLE Manager not initialized');
      return;
    }

    console.log('🔍 Starting BLE scan...');

    this.manager.startDeviceScan(
      [AURASYNC_SERVICE_UUID],
      { allowDuplicates: true },
      (error, bleDevice) => {
        if (error) {
          console.error('Scan error:', error);
          onError?.(error);
          return;
        }

        if (bleDevice && bleDevice.serviceUUIDs?.includes(AURASYNC_SERVICE_UUID)) {
          const device: Device = this.mapBLEDeviceToDevice(bleDevice);
          onDeviceFound(device);
        }
      }
    );
  }

  /**
   * Stop scanning
   */
  stopScanning() {
    this.manager.stopDeviceScan();
    console.log('🛑 BLE scan stopped');
  }

  /**
   * Start advertising (peripheral mode)
   * Note: BLE advertising is limited on React Native
   * This is a placeholder for when expo-bluetooth-peripheral or similar is available
   */
  async startAdvertising(deviceName: string): Promise<boolean> {
    try {
      // BLE advertising is not directly supported in react-native-ble-plx
      // For MVP, devices will only scan and connect to each other
      // Full peer-to-peer requires native module implementation
      console.warn('⚠️ BLE Advertising not implemented - using scan-only mode');
      return false;
    } catch (error) {
      console.error('❌ Advertising error:', error);
      return false;
    }
  }

  /**
   * Connect to a device
   */
  async connectToDevice(deviceId: string): Promise<boolean> {
    try {
      console.log(`🔗 Connecting to device: ${deviceId}`);
      
      const device = await this.manager.connectToDevice(deviceId, {
        autoConnect: false,
        requestMTU: 512,
      });

      await device.discoverAllServicesAndCharacteristics();
      console.log(`✅ Connected to ${device.name || device.id}`);
      
      return true;
    } catch (error) {
      console.error('❌ Connection error:', error);
      return false;
    }
  }

  /**
   * Disconnect from a device
   */
  async disconnectFromDevice(deviceId: string): Promise<void> {
    try {
      await this.manager.cancelDeviceConnection(deviceId);
      console.log(`🔌 Disconnected from ${deviceId}`);
    } catch (error) {
      console.error('❌ Disconnect error:', error);
    }
  }

  /**
   * Send a text message to a connected device
   */
  async sendMessage(deviceId: string, message: string): Promise<boolean> {
    try {
      const base64Message = Buffer.from(message).toString('base64');
      
      await this.manager.writeCharacteristicWithResponseForDevice(
        deviceId,
        AURASYNC_SERVICE_UUID,
        MESSAGE_CHARACTERISTIC_UUID,
        base64Message
      );

      console.log(`📤 Message sent to ${deviceId}`);
      return true;
    } catch (error) {
      console.error('❌ Message send error:', error);
      return false;
    }
  }

  /**
   * Listen for incoming messages from a device
   */
  async listenForMessages(
    deviceId: string,
    onMessage: (message: string) => void
  ): Promise<void> {
    try {
      this.manager.monitorCharacteristicForDevice(
        deviceId,
        AURASYNC_SERVICE_UUID,
        MESSAGE_CHARACTERISTIC_UUID,
        (error, characteristic) => {
          if (error) {
            console.error('❌ Message monitor error:', error);
            return;
          }

          if (characteristic?.value) {
            const message = Buffer.from(characteristic.value, 'base64').toString('utf-8');
            onMessage(message);
          }
        }
      );
    } catch (error) {
      console.error('❌ Listen setup error:', error);
    }
  }

  /**
   * Send a file chunk
   */
  async sendFileChunk(
    deviceId: string,
    chunk: string
  ): Promise<boolean> {
    try {
      await this.manager.writeCharacteristicWithResponseForDevice(
        deviceId,
        AURASYNC_SERVICE_UUID,
        FILE_CHARACTERISTIC_UUID,
        chunk
      );

      return true;
    } catch (error) {
      console.error('❌ File chunk send error:', error);
      return false;
    }
  }

  /**
   * Listen for incoming file chunks
   */
  async listenForFileChunks(
    deviceId: string,
    onChunk: (chunk: string) => void
  ): Promise<void> {
    try {
      this.manager.monitorCharacteristicForDevice(
        deviceId,
        AURASYNC_SERVICE_UUID,
        FILE_CHARACTERISTIC_UUID,
        (error, characteristic) => {
          if (error) {
            console.error('❌ File monitor error:', error);
            return;
          }

          if (characteristic?.value) {
            onChunk(characteristic.value);
          }
        }
      );
    } catch (error) {
      console.error('❌ File listen setup error:', error);
    }
  }

  /**
   * Get connected devices
   */
  async getConnectedDevices(): Promise<BLEDevice[]> {
    try {
      return await this.manager.connectedDevices([AURASYNC_SERVICE_UUID]);
    } catch (error) {
      console.error('❌ Get connected devices error:', error);
      return [];
    }
  }

  /**
   * Map BLE device to app Device type
   */
  private mapBLEDeviceToDevice(bleDevice: BLEDevice): Device {
    // Calculate approximate distance from RSSI
    const distance = this.calculateDistanceFromRSSI(bleDevice.rssi || -100);
    
    // Generate pseudo-random angle for radar positioning
    const angle = this.generateAngleFromId(bleDevice.id);

    return {
      id: bleDevice.id,
      name: bleDevice.name || bleDevice.localName || 'Unknown Device',
      status: 'nearby',
      rssi: bleDevice.rssi || -100,
      lastSeen: Date.now(),
      distance,
      angle,
      peripheral: bleDevice,
    };
  }

  /**
   * Calculate distance from RSSI (rough approximation)
   * Formula: distance = 10 ^ ((measuredPower - RSSI) / (10 * N))
   * N = path loss exponent (2-4, we use 2.5 for indoor)
   */
  private calculateDistanceFromRSSI(rssi: number): number {
    const measuredPower = -59; // RSSI at 1 meter
    const n = 2.5; // Path loss exponent
    
    if (rssi === 0) {
      return -1.0;
    }

    const ratio = (measuredPower - rssi) / (10 * n);
    const distance = Math.pow(10, ratio);
    
    return Math.min(distance, 10); // Cap at 10 meters for display
  }

  /**
   * Generate consistent angle from device ID (for radar positioning)
   */
  private generateAngleFromId(id: string): number {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = ((hash << 5) - hash) + id.charCodeAt(i);
      hash = hash & hash;
    }
    return Math.abs(hash % 360);
  }

  /**
   * Cleanup
   */
  destroy() {
    this.stopScanning();
    this.stateListener?.remove();
    this.manager.destroy();
    this.isInitialized = false;
    console.log('🧹 BLE Manager destroyed');
  }
}

// Singleton instance
export const BLEManager = new BLEManagerService();
