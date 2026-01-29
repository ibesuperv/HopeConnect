# HopeConnect Client Interface

![React](https://img.shields.io/badge/React-v18-blue?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-v5-blue?style=flat-square&logo=typescript)
![Vite](https://img.shields.io/badge/Bundler-Vite-purple?style=flat-square&logo=vite)
![Tailwind](https://img.shields.io/badge/Style-Tailwind-06B6D4?style=flat-square&logo=tailwindcss)

The user-facing portal for the **HopeConnect** platform. This Single Page Application (SPA) provides the interface for Donors to track their impact and for NGO Officers to manage funds transparently.

> **🔗 Backend Services**: Connects to the [Backend API Gateway](../backend/README.md).

---

## 🏛️ Application Architecture

The frontend is built as a **Role-Aware Console**. It dynamically adapts the UI based on the `user.role` JWT claim.

```mermaid
graph TD
    User([User]) -->|Visit| App[React SPA]
    
    subgraph Context Layer
    App --> Auth[AuthContext]
    end
    
    subgraph Role Views
    Auth -->|Role: Donor| DB_D[Verified Impact Dashboard]
    Auth -->|Role: Officer| DB_O[Fund Management Console]
    end
    
    subgraph Features
    DB_D --> Track[Anonymous Tracking]
    DB_D --> Community[Public Feed]
    DB_O --> Verify[Donation Verification]
    DB_O --> Disburse[Fund Disbursement]
    end
```

---

## 🚀 Key Features

### 1. Transparent Donation Tracking
*   **Anonymous Mode**: Donors can give without signing up and track their funds using a unique `tracking_id`.
*   **Blockchain Stamps**: Verified donations display a "🛡️ On-Chain" badge, pulling proof directly from the smart contract data surfaced by the backend.

### 2. Role-Based Dashboards
*   **For Donors**:
    *   Real-time "Impact Score".
    *   History of all contributions.
    *   Updates from projects they follow.
*   **For NGO Officers**:
    *   **Verification Queue**: Approve incoming donations.
    *   **Disbursement Request**: Upload receipts and trigger smart contract payouts.

### 3. Community Hub
*   **Leaderboard**: Gamified view of top contributors.
*   **Live Feed**: Real-time ticker of incoming donations across the platform.

---

## ⚡ Performance Strategy

To ensure a "MAANG-grade" user experience, we implement:

*   **Code Splitting**: Route-based lazy loading to keep initial bundle size < 100KB.
*   **Optimistic UI**: Immediate feedback on user actions (e.g., "Like", "Donate") before server confirmation.
*   **Asset Optimization**: WebP format for images and SVG for icons.
*   **Accessibility (a11y)**: Full ARIA support and keyboard navigation compliance.

---

## 📂 Project Structure

```text
src/
├── components/        # Reusable UI (Buttons, Modals, Cards)
├── context/           # Global State (AuthContext)
├── pages/             # Route Views
│   ├── Dashboard.tsx  # Dynamic Home
│   ├── ProjectDetails # Complex Campaign View
│   └── ...
├── services/          # API Adapters (Axios/Fetch wrappers)
│   └── api.ts         # Centralized Endpoint Definitions
└── types.ts           # Shared TypeScript Interfaces
```

---

## ⚙️ Setup & Development

### 1. Prerequisites
*   Node.js v18+
*   Backend Server running on port 3001.

### 2. Installation
```bash
npm install
```

### 3. Usage
```bash
# Start Dev Server (Vite)
npm run dev
```
Access the app at `http://localhost:5173`.

> **📝 Note**: To change the Backend API URL (e.g., for deployment), manually edit `src/services/api.ts`:
> ```typescript
> export const API_URL = 'http://your-production-url.com'; 
> ```


### 4. Build for Production
```bash
npm run build
```

### 5. Troubleshooting
*   **CORS Errors**: Ensure the Backend is running on port `3001` and `cors` is enabled.
*   **"Auth Token Expired"**: The app has a 60-second check interval. Re-login to refresh the JWT.
*   **Images Not Loading**: Verify `CLOUDINARY` env variables in the backend.

---

*Verified by HopeConnect.*
