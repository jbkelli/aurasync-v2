/**
 * AuraSync Constants
 * Central configuration for BLE, Audio, and Timing parameters
 */

// ============ BLE CONFIGURATION ============
/**
 * Custom Service UUID for AuraSync devices
 * All AuraSync devices advertise this UUID
 */
export const AURASYNC_SERVICE_UUID = '0000AA00-0000-1000-8000-00805F9B34FB';

/**
 * Characteristic UUID for text messaging
 */
export const MESSAGE_CHARACTERISTIC_UUID = '0000AA01-0000-1000-8000-00805F9B34FB';

/**
 * Characteristic UUID for file transfer chunks
 */
export const FILE_CHARACTERISTIC_UUID = '0000AA02-0000-1000-8000-00805F9B34FB';

/**
 * BLE scan interval in milliseconds
 */
export const BLE_SCAN_INTERVAL = 3000;

/**
 * Device timeout: remove from list if not seen within this period (ms)
 */
export const DEVICE_TIMEOUT = 10000;

// ============ AUDIO CONFIGURATION ============
/**
 * Chirp frequency in Hz (18kHz - near-ultrasonic)
 */
export const CHIRP_FREQUENCY = 18000;

/**
 * Chirp duration in milliseconds
 */
export const CHIRP_DURATION = 200;

/**
 * Interval between chirp broadcasts (ms)
 */
export const CHIRP_INTERVAL = 2000;

/**
 * Amplitude threshold for chirp detection (0.0 - 1.0)
 */
export const CHIRP_DETECTION_THRESHOLD = 0.15;

// ============ FILE TRANSFER ============
/**
 * Maximum chunk size for BLE transfer (bytes)
 * Conservative value for broad device compatibility
 */
export const MAX_CHUNK_SIZE = 512;

/**
 * Timeout for chunk acknowledgment (ms)
 */
export const CHUNK_ACK_TIMEOUT = 5000;

// ============ UI CONFIGURATION ============
/**
 * Radar refresh rate (ms)
 */
export const RADAR_REFRESH_RATE = 100;

/**
 * Maximum radar range in meters (for display scaling)
 */
export const RADAR_MAX_RANGE = 10;
