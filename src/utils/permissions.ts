import { Platform, PermissionsAndroid, Alert } from 'react-native';

/**
 * Permission Utilities for BLE and Audio
 */

export interface PermissionResult {
  granted: boolean;
  message?: string;
}

/**
 * Request Bluetooth permissions (Android 12+)
 */
export const requestBluetoothPermissions = async (): Promise<PermissionResult> => {
  if (Platform.OS === 'ios') {
    // iOS permissions are handled automatically via Info.plist
    return { granted: true };
  }

  try {
    const sdkVersion = typeof Platform.Version === 'number' ? Platform.Version : parseInt(Platform.Version, 10);
    
    if (sdkVersion >= 31) {
      // Android 12+ requires BLUETOOTH_SCAN, BLUETOOTH_CONNECT
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ]);

      const allGranted = Object.values(granted).every(
        (status) => status === PermissionsAndroid.RESULTS.GRANTED
      );

      if (!allGranted) {
        return {
          granted: false,
          message: 'Bluetooth permissions are required for device discovery',
        };
      }
    } else {
      // Android < 12
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ]);

      const allGranted = Object.values(granted).every(
        (status) => status === PermissionsAndroid.RESULTS.GRANTED
      );

      if (!allGranted) {
        return {
          granted: false,
          message: 'Location permission is required for Bluetooth scanning',
        };
      }
    }

    return { granted: true };
  } catch (error) {
    console.error('Permission request error:', error);
    return {
      granted: false,
      message: 'Failed to request permissions',
    };
  }
};

/**
 * Request Audio (Microphone) permissions
 */
export const requestAudioPermissions = async (): Promise<PermissionResult> => {
  if (Platform.OS === 'ios') {
    // iOS handles via Info.plist
    return { granted: true };
  }

  try {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      {
        title: 'Microphone Permission',
        message: 'AuraSync needs microphone access to detect audio chirps',
        buttonPositive: 'OK',
      }
    );

    if (granted === PermissionsAndroid.RESULTS.GRANTED) {
      return { granted: true };
    } else {
      return {
        granted: false,
        message: 'Microphone permission is required for proximity verification',
      };
    }
  } catch (error) {
    console.error('Audio permission error:', error);
    return {
      granted: false,
      message: 'Failed to request microphone permission',
    };
  }
};

/**
 * Show permission denied alert
 */
export const showPermissionAlert = (message: string) => {
  Alert.alert(
    'Permission Required',
    message,
    [{ text: 'OK', style: 'default' }],
    { cancelable: false }
  );
};
