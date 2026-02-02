# AuraSync Architecture Diagram - Phase 1

## Component Hierarchy

```
App.tsx
  └── RadarScreen
        ├── Header (Title + Device Name)
        ├── StatusBar (Nearby/Connecting/Connected counts)
        ├── RadarContainer
        │     ├── RadarGrid (Animated grid + scan pulse)
        │     └── DeviceDot[] (Multiple device markers)
        └── SystemStatus (BLE/Audio/Scanning indicators)
        └── DeviceModal (Detail view on tap)
```

## Data Flow

```
┌─────────────────────────────────────────┐
│          useDeviceStore (Zustand)        │
│  ┌────────────────────────────────────┐ │
│  │  devices: Map<string, Device>      │ │
│  │  messages: Map<string, Message[]>  │ │
│  │  fileTransfers: Map<...>           │ │
│  │                                    │ │
│  │  Actions:                          │ │
│  │  - addOrUpdateDevice()             │ │
│  │  - updateDeviceStatus()            │ │
│  │  - removeDevice()                  │ │
│  │  - addMessage()                    │ │
│  └────────────────────────────────────┘ │
└─────────────────────────────────────────┘
                    ↓
        ┌───────────┴──────────┐
        ↓                      ↓
  RadarScreen              DeviceDot
  (Consumer)              (Consumer)
```

## State Machine (Strict Enforcement)

```
             Initial Discovery
                    │
                    ↓
          ┌─────────────────┐
          │  ⚪ NEARBY       │  ← BLE detected only
          │  (White)        │
          └─────────────────┘
                    │
          Audio Chirp Heard ✅
                    ↓
          ┌─────────────────┐
          │  🟠 CONNECTING   │  ← BLE + Audio verified
          │  (Orange)        │  ← Pulse animation
          └─────────────────┘
                    │
       BLE Connection Established
                    ↓
          ┌─────────────────┐
          │  🟢 CONNECTED    │  ← Full connection
          │  (Green)         │  ← Outer ring
          └─────────────────┘
                    │
            ┌───────┴────────┐
            ↓                ↓
     Text Messaging    File Transfer
     (Phase 4-5)       (Phase 4-5)
```

## Store Status Prevention Logic

```typescript
// In addOrUpdateDevice()
const statusPriority = { 
  nearby: 0, 
  connecting: 1, 
  connected: 2 
};

// Only update if new status >= current status
if (statusPriority[newStatus] >= statusPriority[currentStatus]) {
  // Allow progression
} else {
  // Block regression (e.g., connected → nearby)
  // Only update metadata (RSSI, lastSeen)
}
```

## Radar Positioning Algorithm

```
Distance Calculation (from RSSI):
  normalizedDistance = abs(rssi + 40) / 60
  
Polar to Cartesian:
  x = center + radius × cos(angle)
  y = center + radius × sin(angle)
  
Where:
  - radius = normalizedDistance × (radarSize/2 - margin)
  - angle = device.angle (0-360°)
```

## Phase 1 File Map

```
src/
├── types/
│   └── device.types.ts         [163 lines] - All interfaces
├── store/
│   └── useDeviceStore.ts       [262 lines] - Zustand store
├── screens/
│   └── RadarScreen.tsx         [341 lines] - Main UI
├── components/
│   ├── RadarGrid.tsx           [101 lines] - Animated grid
│   └── DeviceDot.tsx           [120 lines] - Device markers
├── theme/
│   └── colors.ts               [61 lines]  - Color palette
└── utils/
    └── constants.ts            [76 lines]  - Config values
```

**Total Lines of Code: ~1,124 lines**

---

## Next Integration Points (Phase 2)

```
BLEManager (Phase 2)
      ↓
useDeviceStore.addOrUpdateDevice()
      ↓
RadarScreen (re-renders)
      ↓
DeviceDot (updates position/color)

AudioManager (Phase 3)
      ↓
useDeviceStore.updateDeviceStatus('connecting')
      ↓
DeviceDot (triggers pulse animation)
```
