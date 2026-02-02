/**
 * Device Connection Status States
 * - nearby: Device detected via BLE, no audio verification yet
 * - connecting: Audio chirp detected, handshake in progress
 * - connected: BLE connection established, ready for data transfer
 */
export type ConnectionStatus = 'nearby' | 'connecting' | 'connected';

/**
 * Represents a discovered device in the network
 */
export interface Device {
  /** Unique device identifier (BLE UUID or generated) */
  id: string;
  
  /** Human-readable device name */
  name: string;
  
  /** Current connection state */
  status: ConnectionStatus;
  
  /** Signal strength in dBm (for distance calculation) */
  rssi: number;
  
  /** Timestamp of last activity (ms since epoch) */
  lastSeen: number;
  
  /** BLE peripheral object (optional, set when connected) */
  peripheral?: any;
  
  /** Calculated distance in meters (estimated from RSSI) */
  distance?: number;
  
  /** Angle for radar positioning (0-360 degrees) */
  angle?: number;
}

/**
 * Message exchanged between devices
 */
export interface Message {
  id: string;
  deviceId: string;
  content: string;
  timestamp: number;
  isSent: boolean; // true if sent by this device
}

/**
 * File transfer chunk metadata
 */
export interface FileChunk {
  fileId: string;
  fileName: string;
  chunkIndex: number;
  totalChunks: number;
  data: string; // Base64 encoded
}

/**
 * File transfer state
 */
export interface FileTransfer {
  id: string;
  fileName: string;
  fileSize: number;
  deviceId: string;
  progress: number; // 0-100
  chunks: Map<number, string>; // chunkIndex -> data
  isComplete: boolean;
}
