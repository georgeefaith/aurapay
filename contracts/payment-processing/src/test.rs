#![cfg(test)]

use crate::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    Address, BytesN, Env, String, Vec,
};
use ed25519_dalek::{SigningKey, Signer};
use rand::rngs::OsRng;

fn setup_test_env() -> (Env, AuraPayContractClient<'static>, Address, Address, Address, Address, token::Client<'static>) {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register_contract(None, AuraPayContract);
    let client = AuraPayContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    let merchant = Address::generate(&env);
    let payer = Address::generate(&env);

    // Register a token
    let token_admin = Address::generate(&env);
    let token_address = env.register_stellar_asset_contract(token_admin);
    let token_client = token::Client::new(&env, &token_address);

    // Mint tokens
    token_client.mint(&payer, &10000);

    // Initialize Admin
    client.set_admin(&admin);

    (env, client, admin, merchant, payer, token_address, token_client)
}

#[test]
fn test_successful_payment_with_signature() {
    let (env, client, _admin, merchant, payer, token_address, token_client) = setup_test_env();

    // Register Merchant
    client.register_merchant(
        &merchant,
        &String::from_str(&env, "Store"),
        &String::from_str(&env, "Retail Shop"),
        &String::from_str(&env, "shop@test.com"),
        &MerchantCategory::Retail,
    );

    // Setup cryptographic keys for signing the order
    let mut csprng = OsRng;
    let signing_key = SigningKey::generate(&mut csprng);
    let verifying_key = signing_key.verifying_key();

    let order = Order {
        merchant_address: merchant.clone(),
        amount: 1000,
        token: token_address.clone(),
        order_id: String::from_str(&env, "ORDER_123"),
    };

    let message = helper::serialize_order(&env, &order);
    let mut msg_buf = std::vec![0u8; message.len() as usize];
    message.copy_into_slice(&mut msg_buf);

    let signature_obj = signing_key.sign(&msg_buf);
    let signature_bytes = signature_obj.to_bytes();
    let public_key_bytes = verifying_key.to_bytes();

    let signature_val = BytesN::from_array(&env, &signature_bytes);
    let public_key_val = BytesN::from_array(&env, &public_key_bytes);

    // Process Payment
    client.process_payment_with_signature(&payer, &order, &signature_val, &public_key_val);

    // Check balances
    assert_eq!(token_client.balance(&payer), 9000);
    assert_eq!(token_client.balance(&merchant), 1000);

    // Check payment record
    let record = client.get_payment_by_id(&payer, &String::from_str(&env, "ORDER_123"));
    assert_eq!(record.amount, 1000);
    assert_eq!(record.status, PaymentStatus::Completed);
}

#[test]
fn test_successful_refund_flow() {
    let (env, client, _admin, merchant, payer, token_address, token_client) = setup_test_env();

    client.register_merchant(
        &merchant,
        &String::from_str(&env, "Store"),
        &String::from_str(&env, "Retail Shop"),
        &String::from_str(&env, "shop@test.com"),
        &MerchantCategory::Retail,
    );

    let mut csprng = OsRng;
    let signing_key = SigningKey::generate(&mut csprng);
    let verifying_key = signing_key.verifying_key();

    let order = Order {
        merchant_address: merchant.clone(),
        amount: 1000,
        token: token_address.clone(),
        order_id: String::from_str(&env, "ORDER_123"),
    };

    let message = helper::serialize_order(&env, &order);
    let mut msg_buf = std::vec![0u8; message.len() as usize];
    message.copy_into_slice(&mut msg_buf);

    let signature_obj = signing_key.sign(&msg_buf);
    let signature_bytes = signature_obj.to_bytes();
    let public_key_bytes = verifying_key.to_bytes();

    let signature_val = BytesN::from_array(&env, &signature_bytes);
    let public_key_val = BytesN::from_array(&env, &public_key_bytes);

    client.process_payment_with_signature(&payer, &order, &signature_val, &public_key_val);

    // Initiate Refund
    let refund_id = String::from_str(&env, "REF_001");
    let order_id = String::from_str(&env, "ORDER_123");
    client.initiate_refund(&payer, &refund_id, &order_id, &400, &String::from_str(&env, "Returning item"));

    // Approve Refund
    client.approve_refund(&merchant, &refund_id);

    // Execute Refund
    client.execute_refund(&refund_id);

    // Check balances
    assert_eq!(token_client.balance(&payer), 9400);
    assert_eq!(token_client.balance(&merchant), 600);

    // Check payment status update
    let record = client.get_payment_by_id(&payer, &order_id);
    assert_eq!(record.status, PaymentStatus::PartiallyRefunded);
    assert_eq!(record.refunded_amount, 400);
}

#[test]
fn test_get_merchant_payment_history() {
    let (env, client, _admin, merchant, payer, token_address, _token_client) = setup_test_env();

    client.register_merchant(
        &merchant,
        &String::from_str(&env, "Store"),
        &String::from_str(&env, "Retail Shop"),
        &String::from_str(&env, "shop@test.com"),
        &MerchantCategory::Retail,
    );

    let mut csprng = OsRng;
    let signing_key = SigningKey::generate(&mut csprng);
    let verifying_key = signing_key.verifying_key();
    let public_key_bytes = verifying_key.to_bytes();
    let public_key_val = BytesN::from_array(&env, &public_key_bytes);

    // Record 1
    let order1 = Order {
        merchant_address: merchant.clone(),
        amount: 1000,
        token: token_address.clone(),
        order_id: String::from_str(&env, "ORDER_1"),
    };
    let msg1 = helper::serialize_order(&env, &order1);
    let mut buf1 = std::vec![0u8; msg1.len() as usize];
    msg1.copy_into_slice(&mut buf1);
    let sig1 = BytesN::from_array(&env, &signing_key.sign(&buf1).to_bytes());
    client.process_payment_with_signature(&payer, &order1, &sig1, &public_key_val);

    // Record 2
    let order2 = Order {
        merchant_address: merchant.clone(),
        amount: 2000,
        token: token_address.clone(),
        order_id: String::from_str(&env, "ORDER_2"),
    };
    let msg2 = helper::serialize_order(&env, &order2);
    let mut buf2 = std::vec![0u8; msg2.len() as usize];
    msg2.copy_into_slice(&mut buf2);
    let sig2 = BytesN::from_array(&env, &signing_key.sign(&buf2).to_bytes());
    client.process_payment_with_signature(&payer, &order2, &sig2, &public_key_val);

    // Get History (Descending by Amount)
    let history = client.get_merchant_payment_history(
        &merchant,
        &None,
        &10,
        &None,
        &SortField::Amount,
        &SortOrder::Descending
    );

    assert_eq!(history.records.len(), 2);
    assert_eq!(history.records.get(0).unwrap().amount, 2000);
    assert_eq!(history.records.get(1).unwrap().amount, 1000);
}

#[test]
fn test_initiate_multisig_payment_success() {
    let (env, client, _admin, merchant, payer, token_address, token_client) = setup_test_env();

    let approver1 = Address::generate(&env);
    let approver2 = Address::generate(&env);

    let mut approvers = Vec::new(&env);
    approvers.push_back(approver1.clone());
    approvers.push_back(approver2.clone());

    let order = Order {
        merchant_address: merchant.clone(),
        amount: 3000,
        token: token_address.clone(),
        order_id: String::from_str(&env, "ORD_MULTI"),
    };

    let multisig_id = client.initiate_multisig_payment(&payer, &order, &approvers);
    assert_eq!(multisig_id, String::from_str(&env, "ORD_MULTI"));

    // Approve
    client.approve_multisig_payment(&approver1, &multisig_id);
    client.approve_multisig_payment(&approver2, &multisig_id);

    // Execute
    client.execute_multisig_payment(&multisig_id);

    // Verify balance changes
    assert_eq!(token_client.balance(&payer), 7000);
    assert_eq!(token_client.balance(&merchant), 3000);
}
