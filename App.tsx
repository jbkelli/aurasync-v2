import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RadarScreen } from './src/screens/RadarScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { SplashScreen } from './src/components/SplashScreen';
import { useDeviceStore } from './src/store/useDeviceStore';
import { Device } from './src/types/device.types';
import { Platform } from 'react-native';

const Stack = createNativeStackNavigator();

export default function App() {
  const { setMyDeviceInfo } = useDeviceStore();
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    // Initialize device info
    const deviceId = `device-${Math.random().toString(36).substring(7)}`;
    const deviceName = Platform.OS === 'ios' ? 'iPhone' : 'Android Device';
    
    setMyDeviceInfo(deviceId, deviceName);
    
    // Show splash for 2.5 seconds
    setTimeout(() => {
      setIsLoading(false);
    }, 2500);
  }, []);
  
  if (isLoading) {
    return <SplashScreen />;
  }
  
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="Radar">
          {(props) => (
            <RadarScreen
              {...props}
              onDeviceSelect={(device) => {
                setSelectedDevice(device);
                props.navigation.navigate('Chat');
              }}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="Chat">
          {(props) => (
            selectedDevice ? (
              <ChatScreen
                {...props}
                device={selectedDevice}
                onBack={() => props.navigation.goBack()}
              />
            ) : null
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}
