use soroban_sdk::{Env, Bytes, BytesN, IntoVal, TryFromVal};
use crate::types::Order;

pub fn verify_signature(
    env: &Env,
    public_key: &BytesN<32>,
    message: &Bytes,
    signature: &BytesN<64>,
) -> bool {
    env.crypto().ed25519_verify(public_key, message, signature).is_ok()
}

pub fn serialize_order(env: &Env, order: &Order) -> Bytes {
    use soroban_sdk::xdr::ToXdr;
    // Serialize to XDR bytes
    order.to_xdr(env)
}
