# CertiVax

[![CI](https://github.com/your-org/certivax/actions/workflows/ci.yml/badge.svg)](https://github.com/your-org/certivax/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/your-org/certivax/branch/main/graph/badge.svg)](https://codecov.io/gh/your-org/certivax)

**Blockchain-based vaccination records on Stellar — soulbound, verifiable, tamper-proof.**

CertiVax lets governments and healthcare providers issue vaccination records as non-transferable NFTs (soulbound tokens) on the Stellar network via Soroban smart contracts. Patients hold records in their Stellar wallets. Schools, employers, and border agencies verify status on-chain — no central database, no forgery.

---

## Features

- **Issuer-gated minting** — only authorized healthcare providers can issue vaccination NFTs
- **Soulbound tokens** — all transfer attempts are reverted at the contract level
- **On-chain verification** — any third party can verify a wallet's vaccination status publicly
- **SEP-10 authentication** — Stellar Web Auth for secure, replay-protected sessions
- **Analytics service** — vaccination rates, issuer activity, and anomaly detection
- **Fully dockerized** — one command to spin up the entire stack

---

## 🌐 Public Demo Environment

You can explore CertiVax without setting up a local environment by visiting our live testnet demo.

- **Network:** Stellar Testnet
- **Reset Schedule:** Weekly (Every Sunday at 00:00 UTC)

### Testing as an Issuer
To evaluate the issuer flow (minting and revoking records), you can connect your Freighter wallet using testnet credentials. Ensure your wallet is set to Testnet.

> [!WARNING]
> The demo database and contract state are wiped periodically.

---

## 🚀 Staging Environment

A production-equivalent staging environment is automatically deployed on every merge to `main`:

- **URL:** `https://staging.certivax.example.com`
- **Network:** Stellar Testnet
- **Deployment:** Automatic via GitHub Actions
- **Infrastructure:** AWS ECS Fargate

---

## Architecture

```
certivax/
├── .github/                     # GitHub Actions CI/CD workflows
│   └── workflows/
│       └── ci.yml               # CI build and test pipeline
│
├── contracts/                   # Rust — Soroban smart contracts
│   ├── src/
│   │   ├── lib.rs               # Contract entrypoint and tests
│   │   ├── storage.rs           # Key-value storage schemas
│   │   └── events.rs            # Contract event definitions
│   ├── Cargo.toml
│   └── Makefile                 # Build, test, deploy targets
│
├── backend/                     # Node.js — Express REST API
│   ├── src/
│   │   ├── routes/
│   │   │   ├── auth.js          # SEP-10 challenge + verify
│   │   │   ├── vaccination.js   # Issue and fetch records
│   │   │   └── verify.js        # Public verification endpoint
│   │   ├── middleware/
│   │   │   ├── auth.js          # JWT guard middleware
│   │   │   └── issuer.js        # Authorized issuer check
│   │   ├── stellar/
│   │   │   ├── sep10.js         # Challenge generation + signature verify
│   │   │   └── soroban.js       # Contract invocation helpers
│   │   └── app.js
│   │   └── app.test.js          # Integration test suite
│   ├── package.json
│   └── Dockerfile
│
├── frontend/                    # React — Patient & Issuer UI
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Landing.jsx
│   │   │   ├── PatientDashboard.jsx
│   │   │   ├── IssuerDashboard.jsx
│   │   │   └── VerifyPage.jsx
│   │   ├── hooks/
│   │   │   ├── useFreighter.js  # Wallet connect + SEP-10 flow
│   │   │   └── useVaccination.js
│   │   ├── components/
│   │   │   ├── NFTCard.jsx
│   │   │   └── VerificationBadge.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.js
│   └── Dockerfile
│
├── python-service/              # Python — FastAPI analytics
│   ├── main.py
│   ├── routes/
│   │   ├── analytics.py         # Vaccination rates, issuer stats
│   │   └── batch.py             # Bulk verification scripts
│   ├── tests/
│   │   └── test_main.py         # Pytest test suite
│   ├── requirements.txt
│   └── Dockerfile
│
└── docker-compose.yml           # Unified services compose file
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Smart Contracts** | Rust · Soroban SDK |
| **Backend** | Node.js · Express.js · Stellar SDK |
| **Frontend** | React · Freighter API |
| **Analytics** | Python · FastAPI |
| **Auth** | SEP-10 · JWT |
| **Infrastructure** | Docker · Docker Compose |
| **Network** | Stellar Testnet → Mainnet |

---

## Smart Contract

The Soroban contract (`contracts/`) enforces all core rules. No backend can override it.

### Functions

| Function | Access | Description |
| :--- | :--- | :--- |
| `initialize(admin)` | Public | Configures the admin address for the contract |
| `mint_vaccination(patient, vaccine, date, issuer)` | Issuer only | Issues a soulbound vaccination NFT |
| `transfer(...)` | Blocked | Always reverts — tokens are non-transferable |
| `verify_vaccination(wallet)` | Public | Returns vaccination status + metadata list |
| `add_issuer(address)` | Admin only | Authorizes a new healthcare provider |
| `revoke_issuer(address)` | Admin only | Removes issuer authorization |

---

## Quick Start

### Prerequisites
- Rust + `wasm32-unknown-unknown` target
- Node.js 18+
- Python 3.11+
- Docker + Docker Compose
- Freighter Wallet browser extension

### 1. Clone & configure
```bash
git clone https://github.com/your-org/certivax.git
cd certivax
cp .env.example .env
# Fill in your Stellar keys and contract IDs
```

### 2. Setup secret scanning protection
Install git hooks to prevent accidental commits of Stellar secret keys, JWT secrets, and other credentials.
```bash
# Linux/macOS
./scripts/setup-git-hooks.sh

# Windows
.\scripts\setup-git-hooks.ps1
```

### 3. Deploy the contract
```bash
cd contracts
make build       # compile to WASM
make test        # run contract unit tests
make deploy      # deploy to testnet, outputs CONTRACT_ID
```

### 4. Run with Docker
```bash
docker compose up --build
```
- **Frontend**  → `http://localhost:3000`
- **Backend**   → `http://localhost:4000`
- **Analytics** → `http://localhost:8001`

### 5. Run locally (without Docker)
* **Backend:**
  ```bash
  cd backend && npm install && npm run dev
  ```
* **Frontend:**
  ```bash
  cd frontend && npm install && npm run dev
  ```
* **Python Service:**
  ```bash
  cd python-service && pip install -r requirements.txt && python -m uvicorn main:app --port 8001
  ```

---

## Testing

You can run automated test suites for all layers of the stack:

```bash
# Smart contract tests
cd contracts && cargo test

# Backend tests
cd backend && npm test

# Python service tests
cd python-service && python -m pytest
```

---

## Environment Variables

Copy `.env.example` to `.env` and fill in the required values.

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `STELLAR_NETWORK` | no | `testnet` | `testnet` or `mainnet` |
| `HORIZON_URL` | yes | — | Horizon REST API URL for the chosen network |
| `SOROBAN_RPC_URL` | yes | — | Soroban RPC endpoint for contract calls |
| `STELLAR_NETWORK_PASSPHRASE` | yes | — | Must exactly match the target network |
| `VACCINATIONS_CONTRACT_ID` | yes | — | Deployed contract address (starts with C) |
| `ADMIN_SECRET_KEY` | yes | — | Signs admin contract invocations (starts with S) |
| `ADMIN_PUBLIC_KEY` | yes | — | Admin public key (starts with G) |
| `SEP10_SERVER_KEY` | yes | — | Signs SEP-10 challenge transactions (starts with S) |
| `ISSUER_SECRET_KEY` | yes | — | Signs mint/revoke transactions (starts with S) |
| `JWT_SECRET` | yes | — | Signs JWTs; rotate to invalidate all sessions |
| `PORT` | no | `4000` | Backend listen port |
| `LOG_LEVEL` | no | `info` | Winston log level: error, warn, info, debug |
| `RATE_LIMIT_SEP10` | no | `10` | Max SEP-10 requests per IP per minute |
| `RATE_LIMIT_VERIFY` | no | `60` | Max verify requests per IP per minute |
| `AUDIT_LOG_PATH` | no | `./audit.log` | Path to append-only NDJSON audit log |
| `ANALYTICS_PORT` | no | `8001` | Python analytics service port |
| `BACKEND_URL` | no | `http://backend:4000` | Analytics service → backend base URL |
| `ANOMALY_THRESHOLD` | no | `50` | Mint count above which an issuer is flagged |
| `ANOMALY_SCHEDULE_MINUTES`| no | `15` | How often the anomaly check runs |

---

## Security Notes

- **Soulbound enforcement is at the contract level** — no UI or backend can bypass it.
- **Issuer authorization is on-chain** — adding/removing issuers requires an admin-signed contract call.
- **SEP-10 challenges expire** after 5 minutes and are single-use.
- **JWTs are short-lived** (1 hour) and scoped by role.
- **All contract events are emitted** and indexable for audit trails.
- **Security headers (CSP, HSTS, X-Frame-Options, etc.)** protect the backend and frontend against XSS, clickjacking, and MIME sniffing attacks.

---

## License

MIT © CertiVax Contributors
