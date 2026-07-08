use soroban_sdk::{contracttype, Address, String, Vec};

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum DataKey {
    Admin,
    Issuer(Address),
    PatientRecords(Address),
    Record(u32),
    NextTokenId,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct VaccinationRecord {
    pub token_id: u32,
    pub vaccine: String,
    pub date: String,
    pub issuer: Address,
    pub timestamp: u64,
}
