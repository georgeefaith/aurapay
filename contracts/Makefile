.PHONY: build test clean deploy

build:
	cargo build --target wasm32-unknown-unknown --release

test:
	cargo test

clean:
	cargo clean

deploy: build
	soroban contract deploy \
		--wasm target/wasm32-unknown-unknown/release/certivax_contract.wasm \
		--source admin \
		--network testnet
