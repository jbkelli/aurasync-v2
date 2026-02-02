import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import { MAX_CHUNK_SIZE } from './constants';
import { FileChunk, FileTransfer } from '../types/device.types';

/**
 * File Transfer Utilities
 * Handles file chunking, transmission, and reassembly for BLE transfer
 */

/**
 * Pick a file from device storage
 */
export const pickFile = async (): Promise<{ uri: string; name: string; size: number } | null> => {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: '*/*',
      copyToCacheDirectory: true,
    });

    if (result.assets && result.assets.length > 0) {
      const file = result.assets[0];
      return {
        uri: file.uri,
        name: file.name,
        size: file.size || 0,
      };
    }

    return null;
  } catch (error) {
    console.error('❌ File picker error:', error);
    return null;
  }
};

/**
 * Read file and split into base64 chunks
 */
export const chunkFile = async (
  fileUri: string,
  fileName: string,
  chunkSize: number = MAX_CHUNK_SIZE
): Promise<FileChunk[]> => {
  try {
    // Read file as base64
    const base64 = await FileSystem.readAsStringAsync(fileUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const chunks: FileChunk[] = [];
    const totalChunks = Math.ceil(base64.length / chunkSize);
    const fileId = `file-${Date.now()}`;

    // Split into chunks
    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, base64.length);
      const chunkData = base64.substring(start, end);

      chunks.push({
        fileId,
        fileName,
        chunkIndex: i,
        totalChunks,
        data: chunkData,
      });
    }

    console.log(`📦 File chunked: ${fileName} -> ${totalChunks} chunks`);
    return chunks;
  } catch (error) {
    console.error('❌ File chunking error:', error);
    return [];
  }
};

/**
 * Reassemble chunks into complete file
 */
export const reassembleFile = (chunks: Map<number, string>, totalChunks: number): string | null => {
  if (chunks.size !== totalChunks) {
    console.error('❌ Missing chunks:', chunks.size, '/', totalChunks);
    return null;
  }

  try {
    let completeData = '';
    
    // Reassemble in order
    for (let i = 0; i < totalChunks; i++) {
      const chunk = chunks.get(i);
      if (!chunk) {
        console.error('❌ Missing chunk index:', i);
        return null;
      }
      completeData += chunk;
    }

    return completeData;
  } catch (error) {
    console.error('❌ File reassembly error:', error);
    return null;
  }
};

/**
 * Save received file to device
 */
export const saveFile = async (
  base64Data: string,
  fileName: string
): Promise<string | null> => {
  try {
    const fileUri = `${FileSystem.documentDirectory}${fileName}`;
    
    await FileSystem.writeAsStringAsync(fileUri, base64Data, {
      encoding: FileSystem.EncodingType.Base64,
    });

    console.log('💾 File saved:', fileUri);
    return fileUri;
  } catch (error) {
    console.error('❌ File save error:', error);
    return null;
  }
};

/**
 * Calculate transfer progress
 */
export const calculateProgress = (receivedChunks: number, totalChunks: number): number => {
  if (totalChunks === 0) return 0;
  return Math.round((receivedChunks / totalChunks) * 100);
};

/**
 * Format file size for display
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

/**
 * Serialize FileChunk to string for BLE transmission
 */
export const serializeChunk = (chunk: FileChunk): string => {
  return JSON.stringify(chunk);
};

/**
 * Deserialize string back to FileChunk
 */
export const deserializeChunk = (data: string): FileChunk | null => {
  try {
    const chunk = JSON.parse(data);
    return chunk as FileChunk;
  } catch (error) {
    console.error('❌ Chunk deserialization error:', error);
    return null;
  }
};

/**
 * Estimate transfer time based on chunk size and BLE throughput
 * Average BLE throughput: ~10-20 KB/s
 */
export const estimateTransferTime = (fileSizeBytes: number): string => {
  const throughputBytesPerSec = 15000; // Conservative estimate
  const seconds = Math.ceil(fileSizeBytes / throughputBytesPerSec);

  if (seconds < 60) {
    return `~${seconds}s`;
  } else {
    const minutes = Math.ceil(seconds / 60);
    return `~${minutes}m`;
  }
};
