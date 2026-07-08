use soroban_sdk::{contracttype, Address, Env, String, Vec};
use crate::types::{MerchantRecord, PaymentRecord, RefundRecord, GlobalPaymentStats, MultiSigState};

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum DataKey {
    Admin,
    Merchant(Address),
    Payment(String),
    Refund(String),
    GlobalStats,
    CleanupPeriod,
    MerchantList,
    AllPayments,
    MultiSig(String),
}

pub fn get_admin(env: &Env) -> Option<Address> {
    env.storage().instance().get(&DataKey::Admin)
}

pub fn set_admin(env: &Env, admin: &Address) {
    env.storage().instance().set(&DataKey::Admin, admin);
}

pub fn has_admin(env: &Env) -> bool {
    env.storage().instance().has(&DataKey::Admin)
}

pub fn get_merchant(env: &Env, address: &Address) -> Option<MerchantRecord> {
    env.storage().persistent().get(&DataKey::Merchant(address.clone()))
}

pub fn set_merchant(env: &Env, address: &Address, record: &MerchantRecord) {
    env.storage().persistent().set(&DataKey::Merchant(address.clone()), record);
}

pub fn get_payment(env: &Env, order_id: &String) -> Option<PaymentRecord> {
    env.storage().persistent().get(&DataKey::Payment(order_id.clone()))
}

pub fn set_payment(env: &Env, order_id: &String, record: &PaymentRecord) {
    env.storage().persistent().set(&DataKey::Payment(order_id.clone()), record);
}

pub fn get_refund(env: &Env, refund_id: &String) -> Option<RefundRecord> {
    env.storage().persistent().get(&DataKey::Refund(refund_id.clone()))
}

pub fn set_refund(env: &Env, refund_id: &String, record: &RefundRecord) {
    env.storage().persistent().set(&DataKey::Refund(refund_id.clone()), record);
}

pub fn get_global_stats(env: &Env) -> GlobalPaymentStats {
    env.storage().instance().get(&DataKey::GlobalStats).unwrap_or(GlobalPaymentStats {
        total_volume: 0,
        total_payments_count: 0,
        total_refunds_count: 0,
        active_merchants_count: 0,
    })
}

pub fn set_global_stats(env: &Env, stats: &GlobalPaymentStats) {
    env.storage().instance().set(&DataKey::GlobalStats, stats);
}

pub fn get_cleanup_period(env: &Env) -> u64 {
    env.storage().instance().get(&DataKey::CleanupPeriod).unwrap_or(2592000) // Default 30 days
}

pub fn set_cleanup_period(env: &Env, period: u64) {
    env.storage().instance().set(&DataKey::CleanupPeriod, &period);
}

pub fn get_all_payments(env: &Env) -> Vec<String> {
    env.storage().persistent().get(&DataKey::AllPayments).unwrap_or_else(|| Vec::new(env))
}

pub fn set_all_payments(env: &Env, payments: &Vec<String>) {
    env.storage().persistent().set(&DataKey::AllPayments, payments);
}

pub fn get_merchant_list(env: &Env) -> Vec<Address> {
    env.storage().persistent().get(&DataKey::MerchantList).unwrap_or_else(|| Vec::new(env))
}

pub fn set_merchant_list(env: &Env, list: &Vec<Address>) {
    env.storage().persistent().set(&DataKey::MerchantList, list);
}

pub fn get_multisig(env: &Env, multisig_id: &String) -> Option<MultiSigState> {
    env.storage().persistent().get(&DataKey::MultiSig(multisig_id.clone()))
}

pub fn set_multisig(env: &Env, multisig_id: &String, state: &MultiSigState) {
    env.storage().persistent().set(&DataKey::MultiSig(multisig_id.clone()), state);
}
