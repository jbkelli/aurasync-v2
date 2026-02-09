import { BleManager, Device as BLEDevice, State, Characteristic } from 'react-native-ble-plx';
import { Platform, NativeModules, NativeEventEmitter } from 'react-native';
import BLEAdvertiser from 'react-native-ble-advertiser';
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
  private manager: BleManager | null = null;
  private isInitialized: boolean = false;
  private isAdvertising: boolean = false;
  private isAdvertiserInitialized: boolean = false;
  private scanListener: any = null;
  private stateListener: any = null;

  constructor() {
    // Don't initialize BleManager here - wait for explicit initialize() call
    // after permissions are granted
  }

  /**
   * Initialize BLE Advertiser safely
   */
  private async initializeAdvertiser(): Promise<void> {
    try {
      // Check if BLEAdvertiser is available
      if (BLEAdvertiser && typeof BLEAdvertiser.setCompanyId === 'function') {
        BLEAdvertiser.setCompanyId(0x4154); // Custom company ID (AT in hex)
        this.isAdvertiserInitialized = true;
        console.log('✅ BLE Advertiser initialized');
      } else {
        console.warn('⚠️ BLE Advertiser not available');
      }
    } catch (error) {
      console.error('❌ BLE Advertiser initialization error:', error);
      this.isAdvertiserInitialized = false;
    }
  }

  /**
   * Check if Bluetooth is enabled
   */
  async isBluetoothEnabled(): Promise<boolean> {
    try {
      if (!this.manager) {
        return false;
      }
      const state = await this.manager.state();
      return state === State.PoweredOn;
    } catch (error) {
      console.error('Error checking Bluetooth state:', error);
      return false;
    }
  }

  /**
   * Request to enable Bluetooth (Android only)
   */
  async requestEnableBluetooth(): Promise<boolean> {
    try {
      if (!this.manager) {
        return false;
      }
      if (Platform.OS === 'android') {
        await this.manager.enable();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error enabling Bluetooth:', error);
      return false;
    }
  }

  /**
   * Initialize BLE Manager and set up state listener
   */
  async initialize(): Promise<boolean> {
    if (this.isInitialized && this.manager) {
      return true;
    }

    try {
      // Create BleManager instance AFTER permissions are granted
      if (!this.manager) {
        this.manager = new BleManager();
        console.log('✅ BleManager instance created');
      }

      // Initialize BLE Advertiser
      await this.initializeAdvertiser();

      // Check BLE state
      const state = await this.manager.state();
      
      if (state === State.PoweredOn) {
        this.isInitialized = true;
        console.log('✅ BLE Manager initialized');
        return true;
      } else if (state === State.PoweredOff && Platform.OS === 'android') {
        // Try to enable Bluetooth automatically on Android
        console.log('🔄 Attempting to enable Bluetooth...');
        const enabled = await this.requestEnableBluetooth();
        if (enabled) {
          // Wait a bit for Bluetooth to power on
          await new Promise(resolve => setTimeout(resolve, 1000));
          const newState = await this.manager.state();
          if (newState === State.PoweredOn) {
            this.isInitialized = true;
            console.log('✅ BLE Manager initialized after enabling');
            return true;
          }
        }
        console.warn('⚠️ Bluetooth could not be enabled');
        // Don't return false - still mark as initialized so state listener can work
        this.isInitialized = true;
        return false;
      } else {
        console.warn('⚠️ Bluetooth is not powered on:', state);
        // Don't return false - still mark as initialized so state listener can work
        this.isInitialized = true;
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
    if (!this.manager) {
      console.warn('⚠️ BLE Manager not created yet, cannot set up state listener');
      return null;
    }
    // Remove existing listener if any
    if (this.stateListener) {
      this.stateListener.remove();
      this.stateListener = null;
    }
    this.stateListener = this.manager.onStateChange((state) => {
      console.log('BLE State changed:', state);
      // Update initialization state based on Bluetooth state
      if (state === State.PoweredOn && this.manager) {
        this.isInitialized = true;
        console.log('✅ BLE became available - manager ready');
      } else if (state !== State.PoweredOn) {
        console.log('⚠️ BLE not available - marking as not ready');
      }
      callback(state);
    }, true);
    return this.stateListener;
  }

  /**
   * Start scanning for AuraSync devices
   */
  async startScanning(
    onDeviceFound: (device: Device) => void,
    onError?: (error: any) => void
  ) {
    console.log('🔍 startScanning called');
    
    if (!this.manager) {
      const err = 'BLE Manager not created';
      console.error('❌', err);
      onError?.(new Error(err));
      return;
    }

    // Verify Bluetooth is actually on before scanning
    let state: State;
    try {
      state = await this.manager.state();
      console.log('📊 Current BLE state:', state);
      
      if (state !== State.PoweredOn) {
        const err = `Bluetooth not powered on: ${state}`;
        console.error('❌', err);
        onError?.(new Error(err));
        return;
      }
    } catch (error) {
      console.error('❌ Error checking Bluetooth state:', error);
      onError?.(error);
      return;
    }

    // Double check manager still exists after async state check
    if (!this.manager) {
      const err = 'BLE Manager lost during state check';
      console.error('❌', err);
      onError?.(new Error(err));
      return;
    }

    console.log('✅ All checks passed, starting device scan...');

    try {
      this.manager.startDeviceScan(
        [AURASYNC_SERVICE_UUID],
        { allowDuplicates: true },
        (error, bleDevice) => {
          if (error) {
            console.error('❌ Scan callback error:', error);
            onError?.(error);
            return;
          }

          if (bleDevice && bleDevice.serviceUUIDs?.includes(AURASYNC_SERVICE_UUID)) {
            try {
              const device: Device = this.mapBLEDeviceToDevice(bleDevice);
              onDeviceFound(device);
            } catch (mapError) {
              console.error('❌ Error mapping device:', mapError);
            }
          }
        }
      );
      console.log('✅ Device scan started successfully');
    } catch (error) {
      console.error('❌ Exception starting scan:', error);
      onError?.(error);
    }
  }

  /**
   * Stop scanning
   */
  stopScanning() {
    if (!this.manager) {
      return;
    }
    this.manager.stopDeviceScan();
    console.log('🛑 BLE scan stopped');
  }

  /**
   * Start advertising (peripheral mode)
   * Makes this device discoverable to other AuraSync devices
   */
  async startAdvertising(deviceName: string): Promise<boolean> {
    try {
      // Check if advertiser is initialized
      if (!this.isAdvertiserInitialized) {
        console.warn('⚠️ BLE Advertiser not initialized, skipping advertising');
        return false;
      }

      console.log('📡 Starting BLE advertising...');
      
      // Convert UUID to format expected by advertiser (without dashes)
      const uuid = AURASYNC_SERVICE_UUID.replace(/-/g, '');
      
      // Start advertising with the service UUID
      await BLEAdvertiser.broadcast(uuid, [2, 3], {
        advertiseMode: 0, // ADVERTISE_MODE_LOW_LATENCY
        txPowerLevel: 3,  // ADVERTISE_TX_POWER_HIGH
        connectable: true,
        includeDeviceName: true,
        includeTxPowerLevel: true,
      })
      .then((success) => {
        console.log('✅ BLE advertising started:', success);
        this.isAdvertising = true;
      })
      .catch((error) => {
        console.error('❌ Advertising error:', error);
        
        // Fallback: Try with minimal config
        return BLEAdvertiser.broadcast(uuid, [], {
          advertiseMode: 1, // ADVERTISE_MODE_BALANCED
          txPowerLevel: 2,  // ADVERTISE_TX_POWER_MEDIUM
          connectable: false,
        })
        .then(() => {
          this.isAdvertising = true;
        })
        .catch((fallbackError) => {
          console.error('❌ Fallback advertising also failed:', fallbackError);
        });
      });

      return this.isAdvertising;
    } catch (error) {
      console.error('❌ Advertising setup error:', error);
      return false;
    }
  }

  /**
   * Stop advertising
   */
  async stopAdvertising(): Promise<void> {
    try {
      if (!this.isAdvertiserInitialized) {
        return;
      }
      
      if (this.isAdvertising) {
        await BLEAdvertiser.stopBroadcast();
        this.isAdvertising = false;
        console.log('🛑 BLE advertising stopped');
      }
    } catch (error) {
      console.error('❌ Stop advertising error:', error);
    }
  }

  /**
   * Connect to a device
   */
  async connectToDevice(deviceId: string): Promise<boolean> {
    if (!this.manager) {
      console.error('❌ BLE Manager not created');
      return false;
    }

    if (!this.isInitialized) {
      console.error('❌ BLE Manager not initialized');
      return false;
    }

    try {
      // Verify Bluetooth is on
      const state = await this.manager.state();
      if (state !== State.PoweredOn) {
        console.error('❌ Cannot connect - Bluetooth not on:', state);
        return false;
      }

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
    if (!this.manager) {
      console.error('❌ BLE Manager not created');
      return;
    }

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
    if (!this.manager) {
      console.error('❌ BLE Manager not created');
      return false;
    }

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
    if (!this.manager) {
      console.error('❌ BLE Manager not created');
      return;
    }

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
    if (!this.manager) {
      console.error('❌ BLE Manager not created');
      return false;
    }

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
    if (!this.manager) {
      console.error('❌ BLE Manager not created');
      return;
    }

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
    if (!this.manager) {
      console.error('❌ BLE Manager not created');
      return [];
    }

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
    if (this.manager) {
      this.manager.destroy();
    }
    this.isInitialized = false;
    console.log('🧹 BLE Manager destroyed');
  }
}

// Singleton instance
export const BLEManager = new BLEManagerService();
