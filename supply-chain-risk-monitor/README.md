# ⛓ ChainGuard — AI Supply Chain Risk Monitor

> A full-stack hackathon app that scores shipment risk using an ML-style model, logs high-risk alerts immutably on **Algorand**, and visualises everything on a live dashboard.

---

## 🚀 Features

| Feature | Description |
|---|---|
| **ML-Style Risk Engine** | Weighted-feature model (delay ratio, status encoding, route bias, cargo value) → 0–100 risk score |
| **CSV Upload** | Upload any shipment CSV; browser parses it and sends to backend for instant analysis |
| **Role-Based Dashboards** | Separate views for Supplier, Distributor, and Public Ledger |
| **Per-Shipment What-If Drawer** | Slide-in panel to simulate route/timing changes without touching real data |
| **Shipments Map View** | Static world map with color-coded origin markers and route arcs (react-simple-maps) |
| **Algorand Logging** | Every HIGH-risk alert is logged on-chain via an AVM 8 smart contract (ApplicationNoOpTxn) |
| **Supplier Risk Passport** | Per-supplier HIGH-risk incident counter stored in Algorand global state; readable via API |
| **Persistent State** | Analyzed shipments survive tab switches (state lifted to App.jsx) |
| **Public Ledger** | Read-only view of all on-chain HIGH-risk alerts with Algorand txId links |

---

## 🛠 Tech Stack

**Frontend**
- React 18 + Vite
- Tailwind CSS
- Axios
- react-simple-maps (map view)
- lucide-react (icons)

**Backend**
- Node.js + Express
- algosdk v3 (Algorand)
- nodemon (dev)

**Blockchain**
- Algorand LocalNet (via AlgoKit)
- AVM 8 TEAL smart contract (compiled at runtime — no PyTeal needed)

**Database**
- PostgreSQL (optional — currently replaced with in-memory store for hackathon)

---

## 📁 Project Structure

```
supply-chain-risk-monitor/
├── backend/
│   ├── server.js                   # Express entry point (port 3001)
│   ├── routes/
│   │   ├── analyze.js              # POST /analyzeShipments
│   │   ├── alerts.js               # GET  /alerts
│   │   ├── simulate.js             # POST /simulateShipment  (no Algorand/DB)
│   │   └── supplierRisk.js         # GET  /supplierRisk/:supplierId
│   ├── services/
│   │   ├── riskEngine.js           # ML-style weighted scorer
│   │   ├── algorandLogger.js       # On-chain alert logger
│   │   ├── alertContract.js        # TEAL contract + algod client
│   │   └── alertStore.js           # In-memory alert store
│   └── scripts/
│       └── deployAlertApp.js       # One-time contract deploy script
│
└── frontend/
    ├── src/
    │   ├── App.jsx                  # Role switcher + shared state
    │   ├── views/
    │   │   ├── DistributorView.jsx  # Main dashboard (CSV, cards, table, map)
    │   │   ├── SupplierView.jsx     # Supplier dashboard + Risk Passport
    │   │   └── PublicView.jsx       # Public Ledger (on-chain alerts)
    │   ├── components/
    │   │   ├── ShipmentCard.jsx
    │   │   ├── ShipmentWhatIfDrawer.jsx
    │   │   ├── ShipmentsStaticMap.jsx
    │   │   ├── WhatIfSimulator.jsx
    │   │   ├── CsvUploadPanel.jsx
    │   │   ├── StatsBar.jsx
    │   │   ├── RiskBadge.jsx
    │   │   ├── AlertsTable.jsx
    │   │   └── RiskPassportModal.jsx
    │   └── data/
    │       └── sampleShipments.json
    └── vite.config.js
```

---

## ⚙️ Setup & Running

### Prerequisites
- Node.js 18+
- [AlgoKit](https://developer.algorand.org/algokit/) installed
- AlgoKit LocalNet running: `algokit localnet start`

### 1 — Clone & Install

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2 — Configure Environment

Copy `backend/.env.example` → `backend/.env` and fill in:

```env
# Algorand LocalNet
ALGOD_SERVER=http://localhost
ALGOD_PORT=4001
ALGOD_TOKEN=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa

# Paste your funded LocalNet account mnemonic (25 words)
ALGO_MNEMONIC=word1 word2 ... word25

# Filled in after running the deploy script (step 3)
ALGO_APP_ID=0

# Optional PostgreSQL (leave blank to use in-memory store)
DATABASE_URL=postgresql://postgres:password@localhost:5432/chainguard
```

> **Get a funded mnemonic:** run `algokit localnet console` then use the pre-funded account.

### 3 — Deploy the Smart Contract (once)

```bash
cd backend
node scripts/deployAlertApp.js
```

Copy the printed `ALGO_APP_ID` value into your `.env`:
```env
ALGO_APP_ID=1135
```

### 4 — Start the Servers

```bash
# Terminal 1 — Backend (port 3001)
cd backend
npm run dev

# Terminal 2 — Frontend (port 5173)
cd frontend
npm run dev
```

Open **http://localhost:5173**

---

## 📡 API Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/analyzeShipments` | Score array of shipments; log HIGH-risk to Algorand |
| `GET`  | `/alerts` | Fetch all logged HIGH-risk alerts (in-memory) |
| `POST` | `/simulateShipment` | What-if scorer — no Algorand/DB side effects |
| `GET`  | `/supplierRisk/:id` | Read per-supplier incident count from Algorand global state |

---

## 🔗 Algorand Smart Contract

- **Language:** AVM 8 TEAL (compiled at runtime via algod REST — no PyTeal)
- **Global state:**
  - `alert_count` (uint) — total HIGH-risk alerts logged
  - `last_shipment_id` (bytes) — most recent shipment
  - `last_risk_level` (bytes) — most recent risk level
  - `inc:<supplierId>` (uint) — per-supplier HIGH-risk incident counter

- **Re-deploy after schema changes:**
  ```bash
  node scripts/deployAlertApp.js
  # update ALGO_APP_ID in .env and restart backend
  ```

---

## 🗂 Sample CSV Format

```csv
shipmentId,supplierId,origin,destination,etaDays,actualDays,status,value,pastIncidents
SHP-001,SUP-001,Mumbai,Delhi,5,7,Delayed,75000,true
SHP-002,SUP-002,Chennai,Bangalore,3,3,On Time,30000,false
```

---

## 🏆 Built for Hackathon

ChainGuard demonstrates real-time supply chain risk intelligence with immutable on-chain audit trails — no centralized database required for core functionality.
