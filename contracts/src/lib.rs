#![no_std]
use soroban_sdk::{contract, contractimpl, Address, Env, String, Vec};

mod storage;
mod events;

pub use storage::{DataKey, VaccinationRecord};

#[contract]
pub struct CertiVaxContract;

#[contractimpl]
impl CertiVaxContract {
    pub fn initialize(env: Env, admin: Address) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("Already initialized");
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::NextTokenId, &1u32);
    }

    pub fn get_admin(env: Env) -> Address {
        env.storage().instance().get(&DataKey::Admin).expect("Not initialized")
    }

    pub fn add_issuer(env: Env, issuer: Address) {
        let admin = Self::get_admin(env.clone());
        admin.require_auth();

        env.storage().instance().set(&DataKey::Issuer(issuer.clone()), &true);
        events::emit_issuer_authorized(&env, issuer);
    }

    pub fn revoke_issuer(env: Env, issuer: Address) {
        let admin = Self::get_admin(env.clone());
        admin.require_auth();

        env.storage().instance().set(&DataKey::Issuer(issuer.clone()), &false);
        events::emit_issuer_revoked(&env, issuer);
    }

    pub fn is_issuer(env: Env, address: Address) -> bool {
        env.storage().instance().get(&DataKey::Issuer(address)).unwrap_or(false)
    }

    pub fn mint_vaccination(
        env: Env,
        patient: Address,
        vaccine: String,
        date: String,
        issuer: Address,
    ) -> u32 {
        issuer.require_auth();

        if !Self::is_issuer(env.clone(), issuer.clone()) {
            panic!("Not an authorized issuer");
        }

        let token_id: u32 = env.storage().instance().get(&DataKey::NextTokenId).unwrap_or(1);

        let mut records: Vec<VaccinationRecord> = env
            .storage()
            .persistent()
            .get(&DataKey::PatientRecords(patient.clone()))
            .unwrap_or_else(|| Vec::new(&env));

        for r in records.iter() {
            if r.vaccine == vaccine {
                panic!("Vaccination record already exists for this vaccine");
            }
        }

        let record = VaccinationRecord {
            token_id,
            vaccine: vaccine.clone(),
            date,
            issuer: issuer.clone(),
            timestamp: env.ledger().timestamp(),
        };

        records.push_back(record.clone());
        env.storage().persistent().set(&DataKey::PatientRecords(patient.clone()), &records);
        env.storage().persistent().set(&DataKey::Record(token_id), &record);

        env.storage().instance().set(&DataKey::NextTokenId, &(token_id + 1));

        events::emit_mint(&env, patient, token_id, vaccine, issuer);

        token_id
    }

    pub fn verify_vaccination(env: Env, patient: Address) -> Vec<VaccinationRecord> {
        env.storage()
            .persistent()
            .get(&DataKey::PatientRecords(patient))
            .unwrap_or_else(|| Vec::new(&env))
    }

    pub fn transfer(env: Env, _from: Address, _to: Address, _token_id: u32) {
        panic!("Soulbound tokens are non-transferable");
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::testutils::{Address as _};
    use soroban_sdk::{Env, String};

    #[test]
    fn test_flow() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register_contract(None, CertiVaxContract);
        let client = CertiVaxContractClient::new(&env, &contract_id);

        let admin = Address::generate(&env);
        let issuer = Address::generate(&env);
        let patient = Address::generate(&env);

        client.initialize(&admin);
        assert_eq!(client.get_admin(), admin);

        assert_eq!(client.is_issuer(&issuer), false);

        client.add_issuer(&issuer);
        assert_eq!(client.is_issuer(&issuer), true);

        let vaccine = String::from_str(&env, "COVID-19");
        let date = String::from_str(&env, "2026-07-08");

        let token_id = client.mint_vaccination(&patient, &vaccine, &date, &issuer);
        assert_eq!(token_id, 1);

        let records = client.verify_vaccination(&patient);
        assert_eq!(records.len(), 1);
        let record = records.get(0).unwrap();
        assert_eq!(record.token_id, 1);
        assert_eq!(record.vaccine, vaccine);
        assert_eq!(record.date, date);
        assert_eq!(record.issuer, issuer);

        client.revoke_issuer(&issuer);
        assert_eq!(client.is_issuer(&issuer), false);
    }

    #[test]
    #[should_panic(expected = "Soulbound tokens are non-transferable")]
    fn test_transfer_fails() {
        let env = Env::default();
        let contract_id = env.register_contract(None, CertiVaxContract);
        let client = CertiVaxContractClient::new(&env, &contract_id);

        let from = Address::generate(&env);
        let to = Address::generate(&env);
        client.transfer(&from, &to, &1);
    }
}
