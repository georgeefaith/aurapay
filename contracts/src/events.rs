use soroban_sdk::{symbol_short, Address, Env, String, Symbol};

pub fn emit_mint(env: &Env, patient: Address, token_id: u32, vaccine: String, issuer: Address) {
    let topics = (symbol_short!("mint"), patient, issuer);
    env.events().publish(topics, (token_id, vaccine));
}

pub fn emit_issuer_authorized(env: &Env, issuer: Address) {
    let topics = (Symbol::new(env, "issuer_authorized"), issuer);
    env.events().publish(topics, ());
}

pub fn emit_issuer_revoked(env: &Env, issuer: Address) {
    let topics = (Symbol::new(env, "issuer_revoked"), issuer);
    env.events().publish(topics, ());
}

pub fn emit_admin_transferred(env: &Env, old_admin: Address, new_admin: Address) {
    let topics = (Symbol::new(env, "admin_transfer"), old_admin, new_admin);
    env.events().publish(topics, ());
}
