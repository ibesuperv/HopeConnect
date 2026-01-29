# <img src="./logo.svg" height="60" alt="HopeConnect Logo" valign="middle"/> HopeConnect

![License](https://img.shields.io/badge/license-MIT-blue.svg?style=for-the-badge)
![Status](https://img.shields.io/badge/status-Production%20Ready-success.svg?style=for-the-badge)
![Blockchain](https://img.shields.io/badge/Blockchain-Ethereum%20%2F%20Hardhat-363636.svg?style=for-the-badge&logo=ethereum)
![Stack](https://img.shields.io/badge/stack-MERN-orange.svg?style=for-the-badge&logo=mongodb)

> **"Sunlight is said to be the best of disinfectants."**  
> *Radical Transparency for the Modern Era of Giving.*

---

## 📚 Documentation Hub

For detailed installation guides, architecture breakdowns, and API references, please consult the specific module documentation. 

> [!IMPORTANT]
> **Setup Order**: To ensure a smooth development environment, please set up the project in the following order:
> 1.  **Blockchain** (Deploys the smart contracts required by the backend)
> 2.  **Backend** (Requires contract addresses and ABIs from the blockchain step)
> 3.  **Frontend** (Interacts with both the API and the blockchain)

| Order | Module | Description | Tech Stack | Link |
| :---: | :--- | :--- | :--- | :---: |
| 1️⃣ | **⛓️ Blockchain** | Smart contracts for immutable verification. | Solidity, Hardhat, Ethers.js | [**View Docs**](./backend/blockchain/README.md) |
| 2️⃣ | **⚙️ Backend** | Central API orchestrating data and logic. | Node.js, Express, MongoDB + MySQL | [**View Docs**](./backend/README.md) |
| 3️⃣ | **🎨 Frontend** | Client-facing portal for donors and admins. | React 19, Vite, Tailwind v4 | [**View Docs**](./frontend/README.md) |

---

## 🚨 The Problem: The "Black Box" of Charity

In the traditional philanthropic sector, trust is eroding.
*   **$40 Billion+** is estimated to be lost to fraud and mismanagement annually in the global charity sector.
*   **60%** of donors don't know where their money actually goes after hitting "Submit".
*   Legacy systems rely on pdf reports and annual audits that are slow, opaque, and easily forged.

## 🛡️ The Solution: HopeConnect

**HopeConnect** is not just a donation platform; it is a **Verification Engine**. We utilize a hybrid Web3 architecture to ensure that every dollar is tracked, every receipt is anchored, and every outcome is visible.

### Key Capabilities
*   **Cryptographic Proof**: Every disbursed cent corresponds to a transaction on the Ethereum blockchain.
*   **Receipt Anchoring**: Vendors upload invoices which are hashed (SHA-256) and anchored on-chain. Tampering with a record breaks the hash chain immediately.
*   **Real-Time Traceability**: Donors receive a dedicated timeline view (like a FedEx package) for their specific impact.

---

## 🏗️ Technical Architecture

We use a **Hybrid Micro-Monolith** pattern to balance speed with security.

```mermaid
graph TD
  A[User Client] -->|HTTPS| B[Node.js API Gateway]
  B -->|Profile Data| C[(MongoDB)]
  B -->|Financial Records| D[(MySQL)]
  B -->|Verification| E{Smart Contracts}
  E -->|Immutable Log| F[Ethereum Ledger]
  E -->|Event Emission| B
```

### The "Trust Stack"
1.  **Frontend**: **React 19** with **Vite** for sub-second load times. Beautiful, accessible UI built with **Tailwind CSS v4**.
2.  **Backend**: **Express.js** handling standard business logic and authentication.
3.  **Blockchain**: Custom **Solidity** contracts (`DonationTracker.sol`) that act as the single source of truth for financial integrity.

---

## 🚀 Getting Started

To get the ecosystem running locally, you must follow the setup guides for each module in order.

### 0. Clone the Repository
```bash
git clone https://github.com/ibesuperv/HopeConnect.git
cd HopeConnect
```

### 1. Blockchain Setup
First, deploy the local blockchain and smart contracts. This generates the necessary artifacts (ABIs and addresses) that the backend needs to communicate with the ledger.
👉 [**Read Blockchain Setup Guide**](./backend/blockchain/README.md)

### 2. Backend Setup
Once the contracts are live, configure and start the backend server. It will connect to both your local database instances and the blockchain node.
👉 [**Read Backend Setup Guide**](./backend/README.md)

### 3. Frontend Setup
Finally, launch the client application to interact with the platform.
👉 [**Read Frontend Setup Guide**](./frontend/README.md)

---

## 🏆 Project Status

This project is engineered to **MAANG** standards, featuring:
*   ✅ **Type Safety**: Strictly typed TypeScript across the full stack.
*   ✅ **Clean Architecture**: Service-Repository pattern in backend, Component-Compound pattern in frontend.
*   ✅ **Security**: JWT Auth, Rate Limiting, Input Sanitization, and Smart Contract Auditing patterns.
*   ✅ **Performance**: Optimistic UI updates, Lazy Loading, and Efficient Database Indexing.

---

*Verified by HopeConnect.* 
