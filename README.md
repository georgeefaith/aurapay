# AuraPay

**Scalable, secure, and decentralized payment processing smart contracts for Stellar Soroban.**

AuraPay is a comprehensive payment processing smart contract for the Stellar Soroban network. It features merchant registry management, signature-verified payments, flexible refund claims, multi-signature payment processing, and advanced paginated query history filters.

---

## Features

- **Merchant Registration** — Self-onboarding portal for merchants categorized by domain (Retail, Services, Digital, etc.).
- **Signature-Verified Payments** — Validates payer and merchant-signed order payloads on-chain via Ed25519 cryptography to prevent order tampering.
- **Atomically Settled Refunds** — Enforces a 30-day refund window, partial refunds, cumulative refund limits, and handles balance verification before transferring tokens back to payers.
- **Multi-Signature Payments** — Allows payers to initiate transactions requiring approval from multiple authorized addresses before executing.
- **Cursor-based Query History** — Enables merchants and payers to query histories with sorting (by Date or Amount) and filters (token, status, amounts).
- **Automated Pruning & Archiving** — Provides admin-controlled storage cleanups for expired records.

---

## Project Structure

```
aurapay/
├── .github/
│   └── workflows/
│       └── ci.yml               # GitHub Actions CI workflow
│
├── contracts/
│   └── payment-processing/
│       ├── Cargo.toml           # Soroban contract manifest
│       └── src/
│           ├── lib.rs           # Contract entrypoint and implementation
│           ├── types.rs         # Data structures and schemas
│           ├── storage.rs       # Key-value persistent storage getters/setters
│           ├── error.rs         # Error codes and codespace mappings
│           ├── helper.rs        # Signature checking and serialization helpers
│           └── test.rs          # Cryptographic and business logic unit tests
│
├── Cargo.toml                   # Root workspace manifest
├── Makefile                     # Build, test, clean, and deploy commands
└── README.md                    # Project documentation
```

---

## Prerequisites

Ensure you have the following installed:

- **Rust** (latest stable version): [Install Rust](https://www.rust-lang.org/tools/install)
- **Stellar CLI** (Soroban CLI): [Install Soroban CLI](https://soroban.stellar.org/docs/getting-started/setup#install-the-soroban-cli)
- **Docker Desktop** (for running local networks): [Docker Desktop](https://www.docker.com/products/docker-desktop)

Verify your environment:
```bash
rustc --version
cargo --version
soroban --version
docker --version
```

---

## Setup & Building

### 1. Build the Contract
Navigate to the project root and compile the WebAssembly (WASM) contract target:
```bash
make build
```
The optimized compiled WASM file will be located at:
`target/wasm32-unknown-unknown/release/aurapay_contract.wasm`

### 2. Testing
Run the complete unit test suite (covering signature checking, pagination, and multi-sig execution):
```bash
make test
```

To run a specific test suite:
```bash
# Test successful payment with cryptographic signatures
cargo test test_successful_payment_with_signature

# Test refund rules and balances
cargo test test_successful_refund_flow

# Test pagination history queries
cargo test test_get_merchant_payment_history

# Test multi-signature approvals and execution
cargo test test_initiate_multisig_payment_success
```

---

## Smart Contract Functions Reference

### 1. Merchant Management
* **`register_merchant(merchant_address, name, description, contact_info, category)`**: Onboards a new merchant on-chain.
* **`is_merchant(address)`**: Returns whether a given address is a registered merchant.

### 2. Payment Processing
* **`process_payment_with_signature(payer, order, signature, merchant_public_key)`**: Processes an order payment. Verifies that the order parameters match the merchant's signature, then transfers tokens from the payer to the merchant.

### 3. Refunds
* **`initiate_refund(caller, refund_id, order_id, amount, reason)`**: Submits a refund claim (can be called by the merchant or the payer). Enforces a 30-day limit and validates that the amount does not exceed the paid amount.
* **`approve_refund(caller, refund_id)`**: Approves a pending refund (Admin or Merchant only).
* **`execute_refund(refund_id)`**: Performs the atomic token transfer from the merchant back to the payer and completes the refund.

### 4. Query History
* **`get_merchant_payment_history(merchant, cursor, limit, filter, sort_field, sort_order)`**
* **`get_payer_payment_history(payer, cursor, limit, filter, sort_field, sort_order)`**
* **`get_payment_by_id(caller, order_id)`**
* **`get_global_payment_stats(admin, date_start, date_end)`**

### 5. Multi-Signature Payments
* **`initiate_multisig_payment(payer, order, required_approvers)`**: Creates a pending multi-sig payment order.
* **`approve_multisig_payment(approver, multisig_id)`**: Casts an approval vote for a pending multi-sig payment.
* **`execute_multisig_payment(multisig_id)`**: Settles the payment and transfers tokens once all required approvers have voted.

---

## Local Network Deployment

### 1. Start Stellar local network container
```bash
soroban network container start local
```

### 2. Deploy contract to local network
```bash
soroban contract deploy \
  --wasm target/wasm32-unknown-unknown/release/aurapay_contract.wasm \
  --source-account <your-account-secret-key> \
  --network local
```
Save the returned contract ID (e.g. `C...`).

### 3. Initialize Contract Admin
```bash
soroban contract invoke \
  --id CONTRACT_ID \
  --source-account <admin-secret-key> \
  --network local \
  -- set_admin \
  --admin <admin-address>
```

---

## License

MIT © AuraPay Contributors
