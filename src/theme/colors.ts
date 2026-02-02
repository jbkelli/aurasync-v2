/**
 * AuraSync Dark Mode Theme
 * Cyberpunk-inspired radar aesthetic
 */

export const colors = {
  // Background
  background: '#0A0E1A',
  backgroundSecondary: '#141824',
  
  // Device States
  nearby: '#FFFFFF',      // ⚪ White - BLE detected only
  connecting: '#FF8C00',  // 🟠 Orange - Audio verified, connecting
  connected: '#00FF88',   // 🟢 Green - Fully connected
  
  // Radar UI
  radarGrid: 'rgba(100, 255, 200, 0.15)',
  radarCenter: '#00FF88',
  radarPulse: 'rgba(0, 255, 136, 0.3)',
  
  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#8A92A6',
  textMuted: '#4A5568',
  
  // Accents
  accent: '#00D9FF',
  accentDark: '#0088AA',
  
  // Status
  success: '#00FF88',
  warning: '#FF8C00',
  error: '#FF4444',
  
  // Chat
  messageSent: '#1E3A5F',
  messageReceived: '#1F2937',
  
  // UI Elements
  border: 'rgba(255, 255, 255, 0.1)',
  overlay: 'rgba(10, 14, 26, 0.9)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const fontSizes = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 18,
  xl: 24,
  xxl: 32,
};
