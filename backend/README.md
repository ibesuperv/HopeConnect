# HopeConnect Backend Service

![Node.js](https://img.shields.io/badge/Node.js-v18+-green?style=flat-square&logo=node.js)
![Express](https://img.shields.io/badge/Express-v5-white?style=flat-square&logo=express)
![MySQL](https://img.shields.io/badge/MySQL-Relational-blue?style=flat-square&logo=mysql)
![MongoDB](https://img.shields.io/badge/MongoDB-Audit%20Log-green?style=flat-square&logo=mongodb)

The core orchestration layer for the **HopeConnect** platform. This service bridges the gap between Web 2.0 efficiency and Web 3.0 transparency, implementing a **Dual-Write Architecture** to ensure data integrity across traditional databases and the implementation blockchain.

> **🔗 Blockchain Documentation**: For deep scrutiny of the smart contracts and ledger logic, please refer to the [Blockchain Layer Documentation](./blockchain/README.md).

---

## 🏗️ System Architecture

The backend is designed as a **Gateway Service**, managing the synchronization between off-chain data and on-chain proofs.

### Hybrid Database Strategy
1.  **MySQL (Relational)**: Handles high-velocity transactional data (Users, Donations, Projects) with ACID compliance.
2.  **MongoDB (Document)**: Serves as an immutable append-only store for **Audit Logs** and **Blockchain Receipts**, ensuring a complete forensic trail.

### The "Dual-Write" Pattern
To guarantee consistency, the system employs a synchronous two-phase commit strategy:
1.  **Phase 1**: Persist intent in MySQL (`status: pending`).
2.  **Phase 2**: execute Smart Contract transaction on Ethereum.
3.  **Phase 3**: Upon block confirmation, confirm status in MySQL (`status: verified`) and index the event in MongoDB.

```mermaid
graph TD
    Client[Frontend] -->|REST API| API[Express Gateway]
    
    subgraph Persistence Layer
    API -->|ACID Transaction| SQL[(MySQL)]
    API -->|Event Log| Mongo[(MongoDB)]
    end
    
    subgraph Trust Layer
    API -->|Ethers.js| Chain[Ethereum/Hardhat]
    Chain -.->|Receipt| API
    end
```

---

## 📡 API Reference

We adhere to RESTful principles. All protected routes require a `Bearer <token>` header.

| Domain | Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- | :---: |
| **Auth** | `POST` | `/api/v1/auth/login` | Authenticate user & issue JWT. | ❌ |
| | `POST` | `/api/v1/auth/register` | Create a new Donor or Officer account. | ❌ |
| **Donations** | `POST` | `/api/v1/donations` | Initiate a donation workflow. | ✅ |
| | `GET` | `/api/v1/donations/track/:id` | Public tracking of donation status. | ❌ |
| **Projects** | `GET` | `/api/v1/projects` | List all active charity campaigns. | ❌ |
| | `POST` | `/api/v1/projects` | Create a new campaign (Officer only). | ✅ |
| **Integrity** | `POST` | `/api/v1/receipts/anchor` | Hash & timestamp a receipt on-chain. | ✅ |

---

## 📂 Project Structure

```text
src/
├── lib/               # Core Utilities & configurations
│   ├── abi/           # Smart Contract Interfaces (See Setup)
│   ├── blockchain.js  # Blockchain Adapter (Ethers.js v6)
│   └── audit.js       # Centralized Audit Logging
├── models/            
│   ├── mysql/         # Sequelize Definitions (Structured)
│   └── mongo/         # Mongoose Schemas (Unstructured)
├── routes/            # REST API Controllers
└── middleware/        # JWT Auth & RBAC Security
```

---

## ⚙️ Installation & Setup

### 1. Prerequisites
*   Node.js v18+
*   **MySQL Server** running locally.
*   **MongoDB Server** running locally.

### 2. Database Initialization
*   **MySQL**: You must create the database schema manually before starting.
    ```sql
    CREATE DATABASE charity_tracker;
    ```
*   **MongoDB**: Automatically provisioned on first write.

### 3. Dependency Installation
```bash
npm install
```

### 4. Configuration
Create a `.env` file in the root of the backend (`v:\DBMS\backend\.env`).

```env
PORT=3001

# --- Persistence ---
MONGO_URI=mongodb://localhost:27017/donationdb
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=charity_tracker

# --- Blockchain (See Blockchain Docs) ---
BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545
BLOCKCHAIN_PRIVATE_KEY=0x...  # From Hardhat Node
DONATION_CONTRACT_ADDRESS=0x... # From Deployment

# --- Security & Services ---
JWT_SECRET=your_secure_secret
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

### 5. ⚠️ CRITICAL: ABI Synchronization
The backend requires the compiled Smart Contract ABI to interact with the ledger.

1.  Compile the contracts: `cd blockchain && npx hardhat compile`
2.  Locate artifact: `blockchain/artifacts/contracts/DonationWorkflow.sol/DonationWorkflow.json`
3.  **Copy & Rename**: Paste it into `src/lib/abi/` as **`DonationWorkflowABI.json`**.

---

## 🚀 Execution

```bash
# Start Development Server
npm run dev
```

**Health Check**:
```text
✔ Server running on port 3001
✔ MySQL Connected & Synced
✔ MongoDB Connected
```

---

*Verified by HopeConnect.*
