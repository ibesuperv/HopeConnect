# Security Policy

At **HopeConnect**, we handle sensitive financial data and charitable funds. Security is not an afterthought; it is our primary commitment.

## 🛡️ Supported Versions

Only the latest `main` branch version is currently supported for security updates.

| Version | Supported |
| :--- | :---: |
| 1.x.x | ✅ |
| < 1.0 | ❌ |

## 🐛 Reporting a Vulnerability

If you discover a security vulnerability within HopeConnect (Backend API, Smart Contracts, or Frontend), please follow these steps:

1.  **Do NOT create a public GitHub issue.** We practice Responsible Disclosure.
2.  Email our security team at `security@hopeconnect.org`.
3.  Include a detailed description of the vulnerability and steps to reproduce.
4.  Our team will acknowledge receipt within **24 hours**.

## ⛓️ Smart Contract Audits

All smart contracts in the `/backend/blockchain` directory are subject to strict scrutiny.

*   **Static Analysis**: We use Slither and MythX for automated vulnerability detection.
*   **Manual Review**: All state-changing functions are manually reviewed for re-entrancy and overflow/underflow risks.

## 🔑 Critical Security Controls

*   **RBAC**: Role-Based Access Control is enforced at the smart contract level (`onlyAdmin`).
*   **JWT**: All API endpoints are secured using RS256 signed JWTs.
*   **Sanitization**: All inputs are sanitized to prevent SQL Injection and XSS attacks.

---

*Verified by HopeConnect.*
