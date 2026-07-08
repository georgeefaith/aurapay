#![no_std]
use soroban_sdk::{contract, contractimpl, Address, Bytes, BytesN, Env, String, Vec, token};

mod types;
mod error;
mod storage;
mod helper;
mod test;

pub use types::{
    MerchantCategory, MerchantRecord, PaymentStatus, Order, PaymentRecord,
    RefundStatus, RefundRecord, PaymentFilter, SortField, SortOrder,
    PaymentHistoryResult, GlobalPaymentStats, MultiSigState
};
pub use error::ContractError;

#[contract]
pub struct AuraPayContract;

#[contractimpl]
impl AuraPayContract {
    pub fn set_admin(env: Env, admin: Address) {
        if storage::has_admin(&env) {
            let current_admin = storage::get_admin(&env).unwrap();
            current_admin.require_auth();
        }
        storage::set_admin(&env, &admin);
    }

    pub fn get_admin(env: Env) -> Option<Address> {
        storage::get_admin(&env)
    }

    pub fn register_merchant(
        env: Env,
        merchant_address: Address,
        name: String,
        description: String,
        contact_info: String,
        category: MerchantCategory,
    ) {
        merchant_address.require_auth();

        if storage::get_merchant(&env, &merchant_address).is_some() {
            panic!("Merchant already registered");
        }

        let record = MerchantRecord {
            merchant_address: merchant_address.clone(),
            name,
            description,
            contact_info,
            category,
            registered_at: env.ledger().timestamp(),
        };

        storage::set_merchant(&env, &merchant_address, &record);

        let mut list = storage::get_merchant_list(&env);
        list.push_back(merchant_address);
        storage::set_merchant_list(&env, &list);

        let mut stats = storage::get_global_stats(&env);
        stats.active_merchants_count += 1;
        storage::set_global_stats(&env, &stats);
    }

    pub fn is_merchant(env: Env, address: Address) -> bool {
        storage::get_merchant(&env, &address).is_some()
    }

    pub fn process_payment_with_signature(
        env: Env,
        payer: Address,
        order: Order,
        signature: BytesN<64>,
        merchant_public_key: BytesN<32>,
    ) -> String {
        payer.require_auth();

        if storage::get_payment(&env, &order.order_id).is_some() {
            panic!("Payment already exists");
        }

        let message = helper::serialize_order(&env, &order);
        if !helper::verify_signature(&env, &merchant_public_key, &message, &signature) {
            panic!("Invalid signature");
        }

        let token_client = token::Client::new(&env, &order.token);
        token_client.transfer(&payer, &order.merchant_address, &order.amount);

        let record = PaymentRecord {
            order_id: order.order_id.clone(),
            payer: payer.clone(),
            merchant: order.merchant_address.clone(),
            amount: order.amount,
            token: order.token.clone(),
            paid_at: env.ledger().timestamp(),
            refunded_amount: 0,
            status: PaymentStatus::Completed,
            archived: false,
        };

        storage::set_payment(&env, &order.order_id, &record);

        let mut all_payments = storage::get_all_payments(&env);
        all_payments.push_back(order.order_id.clone());
        storage::set_all_payments(&env, &all_payments);

        let mut stats = storage::get_global_stats(&env);
        stats.total_volume += order.amount;
        stats.total_payments_count += 1;
        storage::set_global_stats(&env, &stats);

        order.order_id
    }

    pub fn initiate_refund(
        env: Env,
        caller: Address,
        refund_id: String,
        order_id: String,
        amount: i128,
        reason: String,
    ) {
        caller.require_auth();

        let payment = storage::get_payment(&env, &order_id).expect("Payment not found");
        
        if caller != payment.merchant && caller != payment.payer {
            panic!("Unauthorized");
        }

        let limit_period = 30 * 24 * 60 * 60; // 30 days
        if env.ledger().timestamp() > payment.paid_at + limit_period {
            panic!("Refund period expired");
        }

        if amount <= 0 || amount + payment.refunded_amount > payment.amount {
            panic!("Invalid refund amount");
        }

        let refund = RefundRecord {
            refund_id: refund_id.clone(),
            order_id,
            amount,
            reason,
            status: RefundStatus::Pending,
            initiated_by: caller,
            approved_by: None,
        };

        storage::set_refund(&env, &refund_id, &refund);
    }

    pub fn approve_refund(env: Env, caller: Address, refund_id: String) {
        caller.require_auth();

        let mut refund = storage::get_refund(&env, &refund_id).expect("Refund not found");
        let payment = storage::get_payment(&env, &refund.order_id).expect("Payment not found");

        let is_admin = match storage::get_admin(&env) {
            Some(admin) => caller == admin,
            None => false,
        };

        if caller != payment.merchant && !is_admin {
            panic!("Unauthorized to approve refund");
        }

        refund.status = RefundStatus::Approved;
        refund.approved_by = Some(caller);
        storage::set_refund(&env, &refund_id, &refund);
    }

    pub fn execute_refund(env: Env, refund_id: String) {
        let mut refund = storage::get_refund(&env, &refund_id).expect("Refund not found");
        if refund.status != RefundStatus::Approved {
            panic!("Refund not approved");
        }

        let mut payment = storage::get_payment(&env, &refund.order_id).expect("Payment not found");
        payment.merchant.require_auth();

        let token_client = token::Client::new(&env, &payment.token);
        let merchant_balance = token_client.balance(&payment.merchant);
        if merchant_balance < refund.amount {
            panic!("Insufficient merchant balance");
        }

        token_client.transfer(&payment.merchant, &payment.payer, &refund.amount);

        payment.refunded_amount += refund.amount;
        if payment.refunded_amount == payment.amount {
            payment.status = PaymentStatus::FullyRefunded;
        } else {
            payment.status = PaymentStatus::PartiallyRefunded;
        }
        storage::set_payment(&env, &refund.order_id, &payment);

        refund.status = RefundStatus::Completed;
        storage::set_refund(&env, &refund_id, &refund);

        let mut stats = storage::get_global_stats(&env);
        stats.total_refunds_count += 1;
        storage::set_global_stats(&env, &stats);
    }

    pub fn get_merchant_payment_history(
        env: Env,
        merchant: Address,
        cursor: Option<String>,
        limit: u32,
        filter: Option<PaymentFilter>,
        sort_field: SortField,
        sort_order: SortOrder,
    ) -> PaymentHistoryResult {
        merchant.require_auth();

        let all_payments = storage::get_all_payments(&env);
        let mut filtered_records = Vec::new(&env);

        for order_id in all_payments.iter() {
            let payment = storage::get_payment(&env, &order_id).unwrap();
            if payment.merchant != merchant || payment.archived {
                continue;
            }

            if let Some(ref f) = filter {
                if let Some(min) = f.amount_min {
                    if payment.amount < min { continue; }
                }
                if let Some(max) = f.amount_max {
                    if payment.amount > max { continue; }
                }
                if let Some(ref tok) = f.token {
                    if payment.token != *tok { continue; }
                }
                if let Some(stat) = f.status {
                    if payment.status != stat { continue; }
                }
            }

            filtered_records.push_back(payment);
        }

        sort_records(&mut filtered_records, sort_field, sort_order);
        paginate_records(&env, filtered_records, cursor, limit)
    }

    pub fn get_payer_payment_history(
        env: Env,
        payer: Address,
        cursor: Option<String>,
        limit: u32,
        filter: Option<PaymentFilter>,
        sort_field: SortField,
        sort_order: SortOrder,
    ) -> PaymentHistoryResult {
        payer.require_auth();

        let all_payments = storage::get_all_payments(&env);
        let mut filtered_records = Vec::new(&env);

        for order_id in all_payments.iter() {
            let payment = storage::get_payment(&env, &order_id).unwrap();
            if payment.payer != payer || payment.archived {
                continue;
            }

            if let Some(ref f) = filter {
                if let Some(min) = f.amount_min {
                    if payment.amount < min { continue; }
                }
                if let Some(max) = f.amount_max {
                    if payment.amount > max { continue; }
                }
                if let Some(ref tok) = f.token {
                    if payment.token != *tok { continue; }
                }
                if let Some(stat) = f.status {
                    if payment.status != stat { continue; }
                }
            }

            filtered_records.push_back(payment);
        }

        sort_records(&mut filtered_records, sort_field, sort_order);
        paginate_records(&env, filtered_records, cursor, limit)
    }

    pub fn get_payment_by_id(env: Env, caller: Address, order_id: String) -> PaymentRecord {
        caller.require_auth();
        let payment = storage::get_payment(&env, &order_id).expect("Payment not found");
        
        let is_admin = match storage::get_admin(&env) {
            Some(admin) => caller == admin,
            None => false,
        };

        if caller != payment.payer && caller != payment.merchant && !is_admin {
            panic!("Unauthorized");
        }

        payment
    }

    pub fn get_global_payment_stats(
        env: Env,
        admin: Address,
        date_start: Option<u64>,
        date_end: Option<u64>,
    ) -> GlobalPaymentStats {
        admin.require_auth();
        let expected_admin = storage::get_admin(&env).expect("Admin not set");
        if admin != expected_admin {
            panic!("Not admin");
        }

        let stats = storage::get_global_stats(&env);

        if date_start.is_some() || date_end.is_some() {
            let start = date_start.unwrap_or(0);
            let end = date_end.unwrap_or(u64::MAX);

            let all_payments = storage::get_all_payments(&env);
            let mut volume = 0;
            let mut payments_count = 0;

            for order_id in all_payments.iter() {
                let payment = storage::get_payment(&env, &order_id).unwrap();
                if payment.paid_at >= start && payment.paid_at <= end {
                    volume += payment.amount;
                    payments_count += 1;
                }
            }

            return GlobalPaymentStats {
                total_volume: volume,
                total_payments_count: payments_count,
                total_refunds_count: stats.total_refunds_count,
                active_merchants_count: stats.active_merchants_count,
            };
        }

        stats
    }

    pub fn update_payment_status(env: Env, caller: Address, order_id: String, refunded_amount: i128) {
        caller.require_auth();
        let mut payment = storage::get_payment(&env, &order_id).expect("Payment not found");

        let is_admin = match storage::get_admin(&env) {
            Some(admin) => caller == admin,
            None => false,
        };

        if caller != payment.merchant && !is_admin {
            panic!("Unauthorized");
        }

        payment.refunded_amount = refunded_amount;
        if refunded_amount >= payment.amount {
            payment.status = PaymentStatus::FullyRefunded;
        } else if refunded_amount > 0 {
            payment.status = PaymentStatus::PartiallyRefunded;
        } else {
            payment.status = PaymentStatus::Completed;
        }

        storage::set_payment(&env, &order_id, &payment);
    }

    pub fn archive_payment_record(env: Env, admin: Address, order_id: String) {
        admin.require_auth();
        let expected_admin = storage::get_admin(&env).expect("Admin not set");
        if admin != expected_admin {
            panic!("Not admin");
        }

        let mut payment = storage::get_payment(&env, &order_id).expect("Payment not found");
        payment.archived = true;
        storage::set_payment(&env, &order_id, &payment);
    }

    pub fn cleanup_expired_payments(env: Env, admin: Address) {
        admin.require_auth();
        let expected_admin = storage::get_admin(&env).expect("Admin not set");
        if admin != expected_admin {
            panic!("Not admin");
        }

        let cleanup_period = storage::get_cleanup_period(&env);
        let all_payments = storage::get_all_payments(&env);
        let current_time = env.ledger().timestamp();

        for order_id in all_payments.iter() {
            let mut payment = storage::get_payment(&env, &order_id).unwrap();
            if current_time > payment.paid_at + cleanup_period {
                payment.archived = true;
                storage::set_payment(&env, &order_id, &payment);
            }
        }
    }

    pub fn set_payment_cleanup_period(env: Env, admin: Address, period: u64) {
        admin.require_auth();
        let expected_admin = storage::get_admin(&env).expect("Admin not set");
        if admin != expected_admin {
            panic!("Not admin");
        }

        storage::set_cleanup_period(&env, period);
    }

    pub fn initiate_multisig_payment(
        env: Env,
        payer: Address,
        order: Order,
        required_approvers: Vec<Address>,
    ) -> String {
        payer.require_auth();

        if storage::get_payment(&env, &order.order_id).is_some() {
            panic!("Payment already exists");
        }

        let state = MultiSigState {
            order: order.clone(),
            payer,
            required_approvers,
            approvals: Vec::new(&env),
            executed: false,
        };

        storage::set_multisig(&env, &order.order_id, &state);
        order.order_id
    }

    pub fn approve_multisig_payment(env: Env, approver: Address, multisig_id: String) {
        approver.require_auth();

        let mut state = storage::get_multisig(&env, &multisig_id).expect("Multisig payment not found");
        if state.executed {
            panic!("Multisig payment already executed");
        }

        let mut is_required = false;
        for req in state.required_approvers.iter() {
            if req == approver {
                is_required = true;
                break;
            }
        }
        if !is_required {
            panic!("Unauthorized approver");
        }

        for app in state.approvals.iter() {
            if app == approver {
                return;
            }
        }

        state.approvals.push_back(approver);
        storage::set_multisig(&env, &multisig_id, &state);
    }

    pub fn execute_multisig_payment(env: Env, multisig_id: String) {
        let mut state = storage::get_multisig(&env, &multisig_id).expect("Multisig payment not found");
        if state.executed {
            panic!("Multisig payment already executed");
        }

        if state.approvals.len() < state.required_approvers.len() {
            panic!("MultiSigIncomplete");
        }

        let token_client = token::Client::new(&env, &state.order.token);
        token_client.transfer(&state.payer, &state.order.merchant_address, &state.order.amount);

        let record = PaymentRecord {
            order_id: state.order.order_id.clone(),
            payer: state.payer.clone(),
            merchant: state.order.merchant_address.clone(),
            amount: state.order.amount,
            token: state.order.token.clone(),
            paid_at: env.ledger().timestamp(),
            refunded_amount: 0,
            status: PaymentStatus::Completed,
            archived: false,
        };

        storage::set_payment(&env, &state.order.order_id, &record);

        let mut all_payments = storage::get_all_payments(&env);
        all_payments.push_back(state.order.order_id.clone());
        storage::set_all_payments(&env, &all_payments);

        let mut stats = storage::get_global_stats(&env);
        stats.total_volume += state.order.amount;
        stats.total_payments_count += 1;
        storage::set_global_stats(&env, &stats);

        state.executed = true;
        storage::set_multisig(&env, &multisig_id, &state);
    }
}

fn sort_records(records: &mut Vec<PaymentRecord>, sort_field: SortField, sort_order: SortOrder) {
    let len = records.len();
    if len <= 1 {
        return;
    }
    for i in 0..len {
        for j in 0..len - 1 - i {
            let item_a = records.get(j).unwrap();
            let item_b = records.get(j + 1).unwrap();
            
            let cmp = match sort_field {
                SortField::Date => item_a.paid_at.cmp(&item_b.paid_at),
                SortField::Amount => item_a.amount.cmp(&item_b.amount),
            };
            
            let should_swap = match sort_order {
                SortOrder::Ascending => cmp == core::cmp::Ordering::Greater,
                SortOrder::Descending => cmp == core::cmp::Ordering::Less,
            };
            
            if should_swap {
                records.set(j, item_b);
                records.set(j + 1, item_a);
            }
        }
    }
}

fn paginate_records(env: &Env, records: Vec<PaymentRecord>, cursor: Option<String>, limit: u32) -> PaymentHistoryResult {
    let mut paginated = Vec::new(env);
    let mut start_idx = 0;
    let len = records.len();

    if let Some(ref cur) = cursor {
        let mut found = false;
        for i in 0..len {
            if records.get(i).unwrap().order_id == *cur {
                start_idx = i + 1;
                found = true;
                break;
            }
        }
        if !found {
            return PaymentHistoryResult {
                records: paginated,
                next_cursor: None,
            };
        }
    }

    let end_idx = core::cmp::min(start_idx + (limit as usize), len);
    for i in start_idx..end_idx {
        paginated.push_back(records.get(i).unwrap());
    }

    let next_cursor = if end_idx < len {
        Some(paginated.get(paginated.len() - 1).unwrap().order_id)
    } else {
        None
    };

    PaymentHistoryResult {
        records: paginated,
        next_cursor,
    }
}
