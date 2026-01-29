# ⛓️ HopeConnect Blockchain Layer

![Solidity](https://img.shields.io/badge/Solidity-%5E0.8.20-363636?style=flat-square&logo=solidity)
![Hardhat](https://img.shields.io/badge/Built%20With-Hardhat-yellow?style=flat-square)
![Network](https://img.shields.io/badge/Network-Localhost%20%7C%20Sepolia-blue?style=flat-square)

The **Trust Integrity Layer** of the **HopeConnect** platform. This module provides the immutable ledger infrastructure that guarantees transparency for every donation. It leverages Ethereum smart contracts to enforce a trustless verify-then-trust model.

> **🔗 Backend Service**: To understand how this layer integrates with the API Gateway, see the [Backend Service Documentation](../README.md).

---

## 🏛️ Smart Contract Architecture

The core logic is encapsulated in `DonationWorkflow.sol`, a finite state machine designed for auditability.

### Workflow Visualization

```mermaid
graph LR
    User([Donor]) -->|Donate| Backend
    Backend -->|TX: createDonation| Contract[Smart Contract]
    
    subgraph On-Chain State Machine
    Contract --> S1((Created))
    S1 -->|Admin: approve| S2((Approved))
    S2 -->|Admin: disburse| S3((Disbursed))
    end
    
    subgraph Integrity Proof
    Admin([Admin]) -->|Upload Receipt| Cloud
    Cloud -->|Hash| Backend
    Backend -->|TX: anchorReceiptHash| Contract
    end
```

### Key Mechanisms

*   **Finite State Machine (FSM)**: Enforces a strict unidirectional flow (`Created` → `Approved` → `Disbursed`) to prevent race conditions.
*   **Cryptographic Anchoring**: Implements a `receiptAnchoring` pattern. We store the **SHA-256 hash** of off-chain receipts on-chain, effectively notarizing them without high gas costs.
*   **Role-Based Access Control (RBAC)**: Secure maintenance ensuring only authorized `onlyAdmin` calls can trigger state transitions.

---

## 📂 Project Structure

```text
blockchain/
├── contracts/
│   └── DonationWorkflow.sol  # Core business logic
├── scripts/
│   └── deploy.ts             # Deployment & calibration script
├── hardhat.config.ts         # Network & compiler configuration
└── typechain-types/          # Generated TypeScript bindings
```

---

## 🚀 Deployment Guide (Important)

Follow these steps precisely to connect your local blockchain to the backend.

### 1. Start the Local Node
In your terminal (`backend/blockchain` directory), run:

```bash
npx hardhat node
```

**⚠️ CRITICAL STEP**: Keep this terminal open. Look at the output for **Account #0**.

```text
Account #0:  0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266 (10000 ETH)
Private Key: 0xac09...  <-- COPY THIS
```

Copy the **Private Key** for Account #0. You will need this for your backend `.env` file.

### 2. Deploy the Contract
Open a **second terminal** (do not close the first one). Navigate to `backend/blockchain` and run:

```bash
npx hardhat run scripts/deploy.ts --network localhost
```

You will see output like this:

```text
DonationWorkflow deployed to: 0x5FbDB...  <-- COPY THIS
```

Copy this **Deployed Address**.

### 3. Update Backend Configuration
Go to your **backend** directory (`v:\DBMS\backend\.env`) and paste the values you copied:

```env
# ... other config ...

# 1. Paste the Private Key from Step 1 (Account #0)
BLOCKCHAIN_PRIVATE_KEY=0xac09...

# 2. Paste the Deployed Address from Step 2
DONATION_CONTRACT_ADDRESS=0x5FbDB...
```

---

## 📝 Contract Interface

| Function | Access | Description |
| :--- | :--- | :--- |
| `createDonation(id, amount)` | Public | Initializes a new donation record on the ledger. |
| `approveDonation(id)` | Admin | Validates the donation for processing. |
| `disburseDonation(id)` | Admin | Marks funds as released to the beneficiary. |
| `anchorReceiptHash(id, hash)` | Admin | **Core Feature**: Anchors the cryptographic proof of a receipt. |

---

## 🔒 Security & Optimization

*   **Checks-Effects-Interactions**: Prevents re-entrancy attacks by updating state variables before external calls.
*   **Gas Efficiency**: Uses `uint256` for optimized packing where applicable and `calldata` for read-only arguments.
*   **Immutability**: Anchored hashes provide permanent proof of integrity that cannot be altered even by the admin.

---

*Verified by HopeConnect.*
