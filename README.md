# FireSafe 360 - Detection & Environmental Monitoring System

**Project:** Aarvam '26 | **Target Builder:** Google Antigravity  
**System Role:** Hardware-First IoT Environmental & Threat Detection Monitoring Layer

---

## 1. Overview & Core Philosophy

**FireSafe 360** is a hardware-first monitoring platform designed to visualize and persist sensor readings transmitted by an **ESP32-C3** microcontroller node. 

The physical hardware collects environmental and detection signals, transmits them over Wi-Fi to a **ThingSpeak Free Tier** channel relay, and this local full-stack web application retrieves, deduplicates, stores in **MongoDB**, and renders the data in real-time and historical dashboards.

> **Core Principle:** The website is strictly a monitoring and visualization layer. It does not replace, simulate, or dominate physical hardware functionality. No AI/ML models, prediction engines, chatbots, or remote actuator controls are introduced in this version.

---

## 2. Architecture & Data Flow

```mermaid
flowchart LR
    A["ESP32-C3 Firmware Node\n(Sensors & Alert Logic)"] -->|Wi-Fi HTTP/REST| B["ThingSpeak Cloud Relay\n(Free Tier Channel)"]
    B -->|Background Ingestion Poller\n(≥15s rate-safe)| C["FireSafe 360 Backend\n(Node.js / Express API)"]
    C -->|Deduplication & Storage| D[("MongoDB Database\n& Resilient Cache")]
    C -->|REST Endpoints\n(CORS-enabled)| E["FireSafe 360 Frontend\n(React + Tailwind Console)"]
```

---

## 3. Approved Hardware Components & Field Mapping

| Component | Telemetry / Role | Default Field | Values & Treatment |
|---|---|---|---|
| **DHT11** | Ambient Temperature & Relative Humidity | `field1`, `field2` | Latest values (°C, %), trend charts, timestamp |
| **IR Sensor 1** | Digital detection (Zone 1) | `field3` | Independent `DETECTED` / `CLEAR` + event logging |
| **IR Sensor 2** | Digital detection (Zone 2) | `field4` | Independent `DETECTED` / `CLEAR` + event logging |
| **Ultrasonic Sensor** | Proximity distance | `field5` | Distance in cm, time-series chart, flags missing/invalid |
| **LDR** | Ambient light intensity | `field6` | Light level (lux / ADC) & historical trend |
| **Buzzer** | Local audible alarm state | `field7` | Displays state only when explicit state is published |
| **RGB LED** | Status indicator color | `field8` | Visual color badge indicator |
| **SPDT Switch** | Mode / selector state | (Configurable) | Reported state display |
| **Potentiometer** | Adjustable analog input | (Configurable) | Interpreted value display |
| **LCD** | Physical on-device display | *Controlled by ESP32* | On-device display remains local to hardware |
| **Push Buttons (×2)**| On-device physical buttons | (Configurable) | Mode/event display if firmware transmits |

---

## 4. Prerequisites

1. **Node.js**: v18.0.0 or later (v20+ recommended).
2. **MongoDB**: Local MongoDB Community Edition running on `mongodb://127.0.0.1:27017` **OR** a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster connection string.
   > *Note:* If MongoDB is temporarily offline or not yet installed, FireSafe 360 automatically activates an **in-memory resilient store**, preventing backend crashes and allowing continuous monitoring.
3. **ThingSpeak Account**: A channel created on [ThingSpeak](https://thingspeak.com/) with field channels enabled.

---

## 5. Quick Start & Local Run Commands

### Step 1: Install Dependencies
From the repository root:
```bash
npm run install:all
```
*(Or install individually: `cd backend && npm install`, then `cd ../frontend && npm install`)*

### Step 2: Configure Environment Variables
Copy `.env.example` in `backend/`:
```bash
cd backend
cp .env.example .env
```
Edit `backend/.env` with your ThingSpeak and MongoDB credentials:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/firesafe360
THINGSPEAK_CHANNEL_ID=YOUR_CHANNEL_ID
THINGSPEAK_READ_API_KEY=YOUR_READ_API_KEY
POLL_INTERVAL_SECONDS=20
STALE_THRESHOLD_SECONDS=90
OFFLINE_THRESHOLD_SECONDS=240
```

### Step 3: Start the Backend Service
From repository root:
```bash
npm run dev:backend
```
*Backend runs at `http://localhost:5000` with automated background polling.*

### Step 4: Start the Frontend UI Console
In a separate terminal window:
```bash
npm run dev:frontend
```
*Frontend launches at `http://localhost:5173`.*

---

## 6. Backend API Documentation

All secrets (ThingSpeak API keys and MongoDB connection details) remain strictly server-side.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Backend process, MongoDB connection state, and ThingSpeak sync diagnostics. |
| `GET` | `/api/device` | Current ESP32-C3 status (`ONLINE`, `STALE`, `OFFLINE`) with dynamic threshold calculation. |
| `GET` | `/api/readings/latest` | Most recent stored telemetry packet with units and metadata. |
| `GET` | `/api/readings` | Paginated historical readings (`page`, `limit`, `startDate`, `endDate`). |
| `GET` | `/api/events` | Chronological event list for IR state transitions, alerts, and mode changes. |
| `POST`| `/api/ingestion/run` | Protected manual ingestion trigger (Requires `x-ingestion-token` or dev mode). |
| `GET` | `/api/config/mappings` | Safe inspection of active field mappings and sensor units without exposing credentials. |
| `POST`| `/api/demo/seed` | Injects simulated packets explicitly tagged with `isDemoData: true` for testing. |
| `POST`| `/api/demo/clear` | Purges all simulated demo records. |

---

## 7. MongoDB Data Schema

### Collection: `readings`
- `deviceId` (String, indexed)
- `sourceEntryId` (Number, **unique index** — prevents duplicate inserts across polling runs)
- `sourceTimestamp` (Date, indexed)
- `ingestedAt` (Date)
- `temperatureC` (Number, nullable)
- `humidityPercent` (Number, nullable)
- `ir1State` (`'DETECTED'` | `'CLEAR'` | `'UNKNOWN'`)
- `ir2State` (`'DETECTED'` | `'CLEAR'` | `'UNKNOWN'`)
- `distanceCm` (Number, nullable)
- `lightValue` (Number, nullable)
- `buzzerState` (String, optional)
- `ledState` (String, optional)
- `switchState` (String, optional)
- `potentiometerValue` (Number, optional)
- `isDemoData` (Boolean, default false)

*Compound index: `{ deviceId: 1, sourceTimestamp: -1 }`*

### Collection: `events`
- `deviceId` (String)
- `eventType` (String, e.g. `IR1_STATE_CHANGE`, `IR2_STATE_CHANGE`, `BUZZER_ALERT`)
- `sensorName` (String)
- `eventValue` (String)
- `occurredAt` (Date)
- `sourceEntryId` (Number)
- `description` (String)

### Collection: `devices`
- `deviceId` (String, unique)
- `displayName` (String)
- `lastSeenAt` (Date)
- `firmwareVersion` (String)
- `statusMetadata` (Object with status, cloudStatus, lastError)

---

## 8. Inputs Required from Hardware / Firmware Team

Before final deployment, the hardware team must confirm:
1. **ThingSpeak Channel ID** and **Read API Key** (for private channels).
2. **Field Assignments**: Confirmation of which `field1`–`field8` maps to each sensor.
3. **ESP32-C3 Device Identifier**: e.g. `ESP32-C3-FIRE-NODE-01`.
4. **Encoding standards**: Digital state strings (`1`/`0` or `DETECTED`/`CLEAR`).
5. **Update Cadence**: Interval between ESP32 transmissions (must be $\ge 15$ seconds for ThingSpeak Free).

---

## 9. Troubleshooting & Edge Cases

| Issue | Cause | Solution |
|---|---|---|
| **MongoDB Disconnected** | MongoDB service is not started on the host machine. | FireSafe 360 runs in **In-Memory Resilient Cache** automatically. To connect MongoDB, start `mongod` or provide a MongoDB Atlas URI in `backend/.env`. |
| **Device Shows Offline** | No readings have been received from ThingSpeak within `OFFLINE_THRESHOLD_SECONDS` (default: 240s). | Check ESP32-C3 Wi-Fi connection and power. Ensure ESP32 is successfully publishing to ThingSpeak. |
| **HTTP 429 Rate Limit** | Poll interval is faster than 15 seconds. | ThingSpeak Free tier enforces a strict 15s limit. Ensure `POLL_INTERVAL_SECONDS` is set to $\ge 15$ in `backend/.env` (default: 20s). |
| **Duplicate Entries** | Poller requests feeds already saved. | Handled automatically: `sourceEntryId` has a unique constraint; duplicate records are safely ignored without throwing unhandled errors. |

---

## 10. License & Copyright
Developed for **FireSafe 360** (Aarvam '26). All rights reserved.
