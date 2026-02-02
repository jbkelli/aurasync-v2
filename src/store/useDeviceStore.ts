import { create } from 'zustand';
import { Device, Message, FileTransfer, ConnectionStatus } from '../types/device.types';
import { DEVICE_TIMEOUT } from '../utils/constants';

/**
 * Device Store State Interface
 */
interface DeviceStoreState {
  // Core State
  devices: Map<string, Device>;
  messages: Map<string, Message[]>; // deviceId -> Message[]
  fileTransfers: Map<string, FileTransfer>; // transferId -> FileTransfer
  
  // Local Device
  myDeviceId: string;
  myDeviceName: string;
  
  // Status Flags
  isBLEEnabled: boolean;
  isAudioEnabled: boolean;
  isScanning: boolean;
  
  // Actions - Device Management
  addOrUpdateDevice: (device: Device) => void;
  updateDeviceStatus: (deviceId: string, status: ConnectionStatus) => void;
  removeDevice: (deviceId: string) => void;
  cleanupStaleDevices: () => void;
  getDeviceById: (deviceId: string) => Device | undefined;
  getDevicesByStatus: (status: ConnectionStatus) => Device[];
  
  // Actions - Messaging
  addMessage: (deviceId: string, message: Message) => void;
  getMessagesForDevice: (deviceId: string) => Message[];
  clearMessagesForDevice: (deviceId: string) => void;
  
  // Actions - File Transfer
  initFileTransfer: (transfer: FileTransfer) => void;
  updateFileTransferProgress: (transferId: string, progress: number) => void;
  addFileChunk: (transferId: string, chunkIndex: number, data: string) => void;
  completeFileTransfer: (transferId: string) => void;
  
  // Actions - System State
  setMyDeviceInfo: (id: string, name: string) => void;
  setBLEEnabled: (enabled: boolean) => void;
  setAudioEnabled: (enabled: boolean) => void;
  setScanning: (scanning: boolean) => void;
  
  // Utility
  reset: () => void;
}

/**
 * Zustand Store for Device State Management
 * 
 * This store manages the complex state machine for all discovered devices,
 * ensuring strict adherence to the Nearby -> Connecting -> Connected flow.
 */
export const useDeviceStore = create<DeviceStoreState>((set, get) => ({
  // Initial State
  devices: new Map(),
  messages: new Map(),
  fileTransfers: new Map(),
  myDeviceId: '',
  myDeviceName: '',
  isBLEEnabled: false,
  isAudioEnabled: false,
  isScanning: false,
  
  // ========== DEVICE MANAGEMENT ==========
  
  addOrUpdateDevice: (device: Device) => {
    set((state) => {
      const newDevices = new Map(state.devices);
      const existing = newDevices.get(device.id);
      
      // Preserve status if device already exists (don't allow status regression)
      if (existing) {
        // Update only if new status is "higher" in the state machine
        const statusPriority = { nearby: 0, connecting: 1, connected: 2 };
        if (statusPriority[device.status] >= statusPriority[existing.status]) {
          newDevices.set(device.id, { ...existing, ...device });
        } else {
          // Just update metadata (RSSI, lastSeen) without changing status
          newDevices.set(device.id, { ...existing, rssi: device.rssi, lastSeen: device.lastSeen });
        }
      } else {
        newDevices.set(device.id, device);
      }
      
      return { devices: newDevices };
    });
  },
  
  updateDeviceStatus: (deviceId: string, status: ConnectionStatus) => {
    set((state) => {
      const newDevices = new Map(state.devices);
      const device = newDevices.get(deviceId);
      
      if (device) {
        newDevices.set(deviceId, { ...device, status });
      }
      
      return { devices: newDevices };
    });
  },
  
  removeDevice: (deviceId: string) => {
    set((state) => {
      const newDevices = new Map(state.devices);
      newDevices.delete(deviceId);
      
      // Also clean up messages when device is removed
      const newMessages = new Map(state.messages);
      newMessages.delete(deviceId);
      
      return { devices: newDevices, messages: newMessages };
    });
  },
  
  cleanupStaleDevices: () => {
    const now = Date.now();
    set((state) => {
      const newDevices = new Map(state.devices);
      
      // Remove devices not seen within DEVICE_TIMEOUT
      Array.from(newDevices.entries()).forEach(([id, device]) => {
        if (now - device.lastSeen > DEVICE_TIMEOUT) {
          newDevices.delete(id);
        }
      });
      
      return { devices: newDevices };
    });
  },
  
  getDeviceById: (deviceId: string) => {
    return get().devices.get(deviceId);
  },
  
  getDevicesByStatus: (status: ConnectionStatus) => {
    return Array.from(get().devices.values()).filter(device => device.status === status);
  },
  
  // ========== MESSAGING ==========
  
  addMessage: (deviceId: string, message: Message) => {
    set((state) => {
      const newMessages = new Map(state.messages);
      const deviceMessages = newMessages.get(deviceId) || [];
      newMessages.set(deviceId, [...deviceMessages, message]);
      
      return { messages: newMessages };
    });
  },
  
  getMessagesForDevice: (deviceId: string) => {
    return get().messages.get(deviceId) || [];
  },
  
  clearMessagesForDevice: (deviceId: string) => {
    set((state) => {
      const newMessages = new Map(state.messages);
      newMessages.delete(deviceId);
      
      return { messages: newMessages };
    });
  },
  
  // ========== FILE TRANSFER ==========
  
  initFileTransfer: (transfer: FileTransfer) => {
    set((state) => {
      const newTransfers = new Map(state.fileTransfers);
      newTransfers.set(transfer.id, transfer);
      
      return { fileTransfers: newTransfers };
    });
  },
  
  updateFileTransferProgress: (transferId: string, progress: number) => {
    set((state) => {
      const newTransfers = new Map(state.fileTransfers);
      const transfer = newTransfers.get(transferId);
      
      if (transfer) {
        newTransfers.set(transferId, { ...transfer, progress });
      }
      
      return { fileTransfers: newTransfers };
    });
  },
  
  addFileChunk: (transferId: string, chunkIndex: number, data: string) => {
    set((state) => {
      const newTransfers = new Map(state.fileTransfers);
      const transfer = newTransfers.get(transferId);
      
      if (transfer) {
        const newChunks = new Map(transfer.chunks);
        newChunks.set(chunkIndex, data);
        newTransfers.set(transferId, { ...transfer, chunks: newChunks });
      }
      
      return { fileTransfers: newTransfers };
    });
  },
  
  completeFileTransfer: (transferId: string) => {
    set((state) => {
      const newTransfers = new Map(state.fileTransfers);
      const transfer = newTransfers.get(transferId);
      
      if (transfer) {
        newTransfers.set(transferId, { ...transfer, isComplete: true, progress: 100 });
      }
      
      return { fileTransfers: newTransfers };
    });
  },
  
  // ========== SYSTEM STATE ==========
  
  setMyDeviceInfo: (id: string, name: string) => {
    set({ myDeviceId: id, myDeviceName: name });
  },
  
  setBLEEnabled: (enabled: boolean) => {
    set({ isBLEEnabled: enabled });
  },
  
  setAudioEnabled: (enabled: boolean) => {
    set({ isAudioEnabled: enabled });
  },
  
  setScanning: (scanning: boolean) => {
    set({ isScanning: scanning });
  },
  
  // ========== UTILITY ==========
  
  reset: () => {
    set({
      devices: new Map(),
      messages: new Map(),
      fileTransfers: new Map(),
      isScanning: false,
    });
  },
}));
