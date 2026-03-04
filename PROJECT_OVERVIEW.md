# Safe Walk - Project Overview

## 🎯 Purpose
Safe Walk is an emergency safety application designed to provide rapid SOS alerts with location tracking, contact management, and multiple trigger mechanisms for emergency situations.

---

## 🛠️ Technology Stack

### Frontend
- **React 18.3** - UI framework
- **TypeScript** - Type-safe development
- **Vite 5.4** - Build tool and dev server
- **React Router 6.30** - Client-side routing
- **TailwindCSS 3.4** - Utility-first styling
- **Radix UI** - Accessible component primitives
- **Lucide React** - Icon library
- **Sonner** - Toast notifications

### Mobile Framework
- **Capacitor 8.0** - Native mobile bridge
- **Android SDK** - Native Android functionality

### Backend & Services
- **Supabase** - Authentication, database, and real-time features
- **Vercel** - Serverless API hosting
- **Twilio** - SMS delivery service (optional)

### Native Plugins
- **@capacitor-community/contacts** - Phone contact access
- **@capacitor-community/speech-recognition** - Voice commands
- **@capacitor-community/text-to-speech** - Voice feedback
- **@capacitor/geolocation** - GPS location tracking
- **@capacitor/haptics** - Vibration feedback
- **@capacitor/local-notifications** - Push notifications
- **@capacitor/network** - Network status monitoring
- **capacitor-voice-recorder** - Audio recording
- **@kevinmarques/capacitor-barometer** - Pressure sensor data

---

## 🚀 Core Features

### 1. Emergency SOS System
- **Panic Button** - Large, accessible emergency trigger
- **Power Button SOS** - Triple-press power button activation (native Android service)
- **Voice Command** - Hands-free activation via speech recognition
- **Accident Detection** - Automatic trigger based on sensor data (barometer, motion)
- **10-Second Countdown** - Cancelable countdown before alert dispatch

### 2. Contact Management
- **Emergency Contacts** - Minimum 2 required for system activation
- **Phone Contact Sync** - Import contacts directly from device
- **Offline Storage** - Local persistence using `localStorage`
- **Cloud Sync** - Automatic synchronization with Supabase when online
- **Relationship Labels** - Categorize contacts (family, friend, etc.)

### 3. Location Services
- **Real-time GPS** - Continuous location tracking
- **Live Location Sharing** - Send current coordinates via SMS
- **Map Integration** - Visual location display (Leaflet/React-Leaflet)
- **Location History** - Track incident locations

### 4. Communication
- **Native SMS** - Direct SMS sending without WhatsApp dependency
- **Foreground Service** - Reliable SMS delivery even when app is backgrounded
- **Voice Recording** - 60-second audio capture during incidents
- **Text-to-Speech** - Voice feedback for status updates

### 5. Offline Capabilities
- **Local Contact Storage** - Emergency contacts saved on device
- **Offline-First Architecture** - Core SOS functions work without internet
- **Sync Queue** - Pending changes sync when connection restored
- **Network Status Indicator** - Visual feedback for connectivity

### 6. User Interface
- **Guardian Mode** - Toggle system armed/disarmed state
- **Sensor Dashboard** - Real-time battery, pressure, and network status
- **Emergency Helplines** - Quick access to police, ambulance, fire services
- **History Tracking** - Log of all SOS incidents
- **Settings Panel** - User profile and app configuration
- **About Page** - Feature documentation

### 7. Security & Permissions
- **Android Permissions**:
  - Location (fine & coarse)
  - Contacts (read & write)
  - SMS sending
  - Audio recording
  - Foreground service
  - Notifications
  - Network state
- **Accessibility Service** - Power button detection
- **Background Execution** - Keep-awake functionality

---

## 📱 App Architecture

### Page Structure
```
/                    → Home (SOS Dashboard)
/contacts            → Emergency Contact Manager
/contacts/select     → Phone Contact Picker
/history             → Incident History
/settings            → User Settings
/about               → Feature Documentation
/onboarding          → First-time setup
/test                → Developer testing mode
```

### Data Flow
1. **User triggers SOS** → Countdown starts
2. **Countdown completes** → Location fetched
3. **SMS sent** to all emergency contacts with location
4. **Voice recording** captured (60s)
5. **Incident logged** to Supabase
6. **Notifications** sent to user

### Storage Layers
- **Supabase (Cloud)**:
  - User authentication
  - Emergency contacts
  - Incident history
  - User profiles
  
- **LocalStorage (Device)**:
  - Emergency contacts (offline backup)
  - Onboarding status
  - User preferences

---

## 🎨 Design System

### Color Scheme
- **Primary (Red)** - Emergency actions, alerts
- **Secondary** - Supporting UI elements
- **Muted** - Background surfaces
- **Destructive** - Warnings, errors

### UI Patterns
- **Glassmorphism** - Frosted glass effect with backdrop blur
- **Shadow Glow** - Red glow for primary actions
- **Premium Cards** - Elevated surfaces with subtle shadows
- **Responsive Layout** - Mobile-first design
- **Fixed Navigation** - Bottom tab bar (Home, Contacts, History, Settings)

### Typography
- **Font Weights**: Black (900), Bold (700), Regular (400)
- **Uppercase Tracking** - Wide letter spacing for labels
- **Size Hierarchy** - Clear visual hierarchy

---

## 🔧 Key Technical Implementations

### 1. Power Button SOS (Native Android)
- **File**: `android/app/src/main/java/com/safewalk/app/PowerButtonSosPlugin.java`
- **Mechanism**: Accessibility service detects power button events
- **Trigger**: 3 presses within 2 seconds
- **Integration**: Capacitor plugin bridges to React

### 2. Offline Contact Persistence
- **File**: `src/hooks/useEmergencyContacts.ts`
- **Strategy**: 
  - Load from `localStorage` immediately
  - Sync with Supabase in background
  - Save to both on every change
  - Show appropriate toast messages

### 3. SMS Sending
- **File**: `src/plugins/SosSmsPlugin.ts`
- **Native**: `android/app/src/main/java/com/safewalk/app/SosSmsPlugin.java`
- **Features**:
  - Foreground service for reliability
  - Dual-SIM support
  - Permission handling
  - Error reporting

### 4. Centralized Scrolling
- **File**: `src/layouts/MainLayout.tsx`
- **Pattern**: 
  - `h-screen flex flex-col` container
  - `flex-1 overflow-y-auto` main content
  - `shrink-0` fixed navigation
  - Pages don't manage their own scrolling

---

## 📦 Build & Deployment

### Development
```bash
npm run dev          # Start Vite dev server
npm run build        # Build web assets
npx cap sync android # Sync to Android project
```

### Android Build
```bash
cd android
./gradlew assembleDebug        # Build APK
./gradlew installDebug         # Install to device
```

### Output
- **APK Location**: `android/app/build/outputs/apk/debug/app-debug.apk`

---

## 🔐 Required Permissions

### Android Manifest
- `ACCESS_FINE_LOCATION` - GPS tracking
- `ACCESS_COARSE_LOCATION` - Network location
- `READ_CONTACTS` - Contact list access
- `WRITE_CONTACTS` - Contact modification
- `SEND_SMS` - SMS sending
- `RECORD_AUDIO` - Voice recording
- `FOREGROUND_SERVICE` - Background SMS
- `POST_NOTIFICATIONS` - Alert notifications
- `BIND_ACCESSIBILITY_SERVICE` - Power button detection

---

## 🎯 User Journey

### First-Time Setup
1. **Onboarding** - Welcome screens
2. **Profile Creation** - Name and basic info
3. **Contact Addition** - Add 2+ emergency contacts
4. **Permission Grants** - Location, SMS, Contacts, etc.
5. **Guardian Mode** - Arm the system

### Emergency Scenario
1. **Trigger** - Panic button / Power button / Voice / Accident
2. **Countdown** - 10 seconds to cancel
3. **Alert Dispatch** - SMS with location sent
4. **Voice Recording** - 60s audio captured
5. **Confirmation** - Toast notification of success
6. **History Log** - Incident recorded

---

## 🚧 Recent Improvements

### Session 1: Contact Persistence
- Implemented offline-first contact storage
- Added cloud sync with Supabase
- Fixed contact name mapping issues

### Session 2: UI/UX Polish
- Fixed scrolling across all pages
- Improved navigation bar positioning
- Enhanced glassmorphism effects
- Added active state indicators

### Session 3: Reliability
- Added `WRITE_CONTACTS` permission
- Improved error messaging
- Removed debug UI elements
- Centralized scroll management

---

## 📝 Notes

- **Minimum Contacts**: 2 required to activate Guardian Mode
- **SMS Format**: "EMERGENCY! [Name] needs help. Location: [Google Maps Link]"
- **Voice Recording**: Stored locally, can be uploaded to cloud
- **Network Resilience**: Core SOS works offline, syncs when online
- **Battery Optimization**: Sensors monitored efficiently

---

## 🔮 Future Enhancements (Potential)

- Push notifications to emergency contacts
- Live location streaming
- Group SOS (multiple users)
- Geofencing alerts
- Integration with emergency services
- Wearable device support
- Multi-language support

---

**Built with ❤️ for Safety**
