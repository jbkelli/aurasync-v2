/**
 * Test script to verify react-native-ble-advertiser is properly linked
 */

import BLEAdvertiser from 'react-native-ble-advertiser';

console.log('=== BLE Advertiser Native Module Test ===');
console.log('BLEAdvertiser object:', BLEAdvertiser);
console.log('broadcast method exists:', typeof BLEAdvertiser.broadcast === 'function');
console.log('stopBroadcast method exists:', typeof BLEAdvertiser.stopBroadcast === 'function');
console.log('setCompanyId method exists:', typeof BLEAdvertiser.setCompanyId === 'function');

if (BLEAdvertiser.broadcast && BLEAdvertiser.stopBroadcast) {
  console.log('✅ Native module appears to be properly linked!');
} else {
  console.log('❌ Native module is NOT properly linked');
}
