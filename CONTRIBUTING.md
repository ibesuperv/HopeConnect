# Contributing to HopeConnect

Thank you for your interest in contributing to **HopeConnect**! We are building a future where charity is transparent, verifiable, and efficient. 

We welcome contributions from the community, whether it's fixing bugs, adding new features, or improving documentation.

## 🛠️ Development Workflow

1.  **Fork the Repository**: Start by forking the [HopeConnect repository](https://github.com/ibesuperv/HopeConnect) to your GitHub account.
2.  **Clone Locally**:
    ```bash
    git clone https://github.com/ibesuperv/HopeConnect.git
    cd HopeConnect
    ```
3.  **Create a Branch**:
    ```bash
    git checkout -b feature/amazing-feature
    ```
4.  **Install Dependencies**: Follow the [Setup Guide](./README.md) to install dependencies for Backend, Frontend, and Blockchain modules.

## 🧑‍💻 Coding Standards

To ensure consistency and quality, please adhere to the following guidelines:

### General
*   **Commit Messages**: Use [Conventional Commits](https://www.conventionalcommits.org/) (e.g., `feat: add donation tracking`, `fix: correct gas limit`).
*   **Documentation**: Update READMEs if you change functionality.

### Frontend (React + TypeScript)
*   **Components**: Use functional components with hooks.
*   **Styling**: Use Tailwind CSS utility classes. Avoid inline styles.
*   **Types**: Strictly type all props and state. Avoid `any`.

### Backend (Node.js + Express)
*   **Architecture**: Follow the Controller-Service-Repository pattern.
*   **Async/Await**: Use `async/await` for asynchronous operations.
*   **Error Handling**: Use the global error handler middleware.

### Blockchain (Solidity)
*   **Security**: Follow standard security patterns (Checks-Effects-Interactions).
*   **Gas**: Optimize for gas usage where possible.
*   **Tests**: Write extensive unit tests in Hardhat/TypeScript.

## 📝 Pull Request Process

1.  Ensure all tests pass locally.
2.  Update the `README.md` with details of changes to the interface, if applicable.
3.  Open a Pull Request against the `main` branch.
4.  Provide a clear description of the problem and solution.
5.  Link to any relevant issues.

## 🐛 Reporting Bugs

If you find a bug, please create an Issue using the provided template. Include:
*   Steps to reproduce.
*   Expected behavior.
*   Actual behavior.
*   Screenshots (if applicable).

---

*Verified by HopeConnect.*
