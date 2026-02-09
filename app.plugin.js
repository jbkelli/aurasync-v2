const {
  withAndroidManifest,
  withAppBuildGradle,
  withSettingsGradle,
  withInfoPlist,
  AndroidConfig,
} = require('@expo/config-plugins');

/**
 * Comprehensive Expo Config Plugin for react-native-ble-advertiser
 * Handles both Android and iOS native module integration
 */

/**
 * Android: Add BLE hardware feature to AndroidManifest
 */
const withBLEHardwareFeature = (config) => {
  return withAndroidManifest(config, async (config) => {
    const androidManifest = config.modResults;
    
    if (!androidManifest.manifest) {
      androidManifest.manifest = {};
    }
    
    if (!androidManifest.manifest['uses-feature']) {
      androidManifest.manifest['uses-feature'] = [];
    }
    
    const features = [
      {
        $: {
          'android:name': 'android.hardware.bluetooth_le',
          'android:required': 'true',
        },
      },
      {
        $: {
          'android:name': 'android.hardware.bluetooth',
          'android:required': 'true',
        },
      },
    ];
    
    features.forEach((feature) => {
      const hasFeature = androidManifest.manifest['uses-feature'].some(
        (f) => f.$?.['android:name'] === feature.$['android:name']
      );
      
      if (!hasFeature) {
        androidManifest.manifest['uses-feature'].push(feature);
      }
    });
    
    return config;
  });
};

/**
 * Android: Add project to settings.gradle
 */
const withBLESettingsGradle = (config) => {
  return withSettingsGradle(config, (config) => {
    let settingsGradle = config.modResults.contents;
    
    // Check if already added
    if (settingsGradle.includes("'react-native-ble-advertiser'")) {
      return config;
    }
    
    // Find the last include statement and add ours after
    const includePattern = /include ':app'/;
    if (includePattern.test(settingsGradle)) {
      settingsGradle = settingsGradle.replace(
        includePattern,
        `include ':app'\ninclude ':react-native-ble-advertiser'\nproject(':react-native-ble-advertiser').projectDir = new File(rootProject.projectDir, '../node_modules/react-native-ble-advertiser/android')`
      );
    }
    
    config.modResults.contents = settingsGradle;
    return config;
  });
};

/**
 * Android: Ensure app/build.gradle has proper dependencies
 */
const withBLEBuildGradle = (config) => {
  return withAppBuildGradle(config, (config) => {
    let buildGradle = config.modResults.contents;
    
    // Check if react-native-ble-advertiser is already added
    if (buildGradle.includes('react-native-ble-advertiser')) {
      return config;
    }
    
    // Find the dependencies block and add our dependency
    const dependenciesRegex = /dependencies\s*\{/;
    if (dependenciesRegex.test(buildGradle)) {
      buildGradle = buildGradle.replace(
        dependenciesRegex,
        `dependencies {\n    implementation project(':react-native-ble-advertiser')`
      );
    }
    
    config.modResults.contents = buildGradle;
    return config;
  });
};

/**
 * iOS: Configure Info.plist for BLE peripheral mode
 */
const withBLEInfoPlist = (config) => {
  return withInfoPlist(config, (config) => {
    const infoPlist = config.modResults;
    
    // Add background modes for BLE
    if (!infoPlist.UIBackgroundModes) {
      infoPlist.UIBackgroundModes = [];
    }
    
    const backgroundModes = ['bluetooth-central', 'bluetooth-peripheral'];
    backgroundModes.forEach((mode) => {
      if (!infoPlist.UIBackgroundModes.includes(mode)) {
        infoPlist.UIBackgroundModes.push(mode);
      }
    });
    
    // Add required device capabilities
    if (!infoPlist.UIRequiredDeviceCapabilities) {
      infoPlist.UIRequiredDeviceCapabilities = [];
    }
    
    if (!infoPlist.UIRequiredDeviceCapabilities.includes('bluetooth-le')) {
      infoPlist.UIRequiredDeviceCapabilities.push('bluetooth-le');
    }
    
    return config;
  });
};

/**
 * Main plugin function
 */
const withBLEAdvertiser = (config) => {
  console.log('🔧 Configuring react-native-ble-advertiser plugin...');
  
  // Android configurations
  config = withBLEHardwareFeature(config);
  config = withBLESettingsGradle(config);
  config = withBLEBuildGradle(config);
  
  // iOS configurations
  config = withBLEInfoPlist(config);
  
  console.log('✅ react-native-ble-advertiser plugin configured');
  
  return config;
};

module.exports = withBLEAdvertiser;
