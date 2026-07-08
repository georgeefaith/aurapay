from fastapi import APIRouter, HTTPException
import os
import httpx
from typing import Dict, Any, List

router = APIRouter()

ANOMALY_THRESHOLD = int(os.getenv("ANOMALY_THRESHOLD", "50"))
ALERT_WEBHOOK_URL = os.getenv("ALERT_WEBHOOK_URL", "")
ALERT_WEBHOOK_TYPE = os.getenv("ALERT_WEBHOOK_TYPE", "slack")

# Simulated or memory-backed activity logs for analysis
issuer_mint_activity = {
    "GBISSUER...": {
        "volume": 12,
        "frequency": "daily",
        "last_active": "2026-07-08T04:00:00Z"
    },
    "GBSUSPICIOUS...": {
        "volume": 75,
        "frequency": "hourly",
        "last_active": "2026-07-08T04:30:00Z"
    }
}

@router.get("/rates")
async def get_rates():
    return {
        "rates": [
            {"vaccine": "COVID-19", "total_minted": 1250, "percentage": 62.5, "region": "North America"},
            {"vaccine": "COVID-19", "total_minted": 850, "percentage": 42.5, "region": "Europe"},
            {"vaccine": "Polio", "total_minted": 450, "percentage": 22.5, "region": "Global"},
            {"vaccine": "Measles", "total_minted": 300, "percentage": 15.0, "region": "Global"}
        ]
    }

@router.get("/issuers")
async def get_issuers():
    return issuer_mint_activity

@router.get("/anomalies")
async def get_anomalies():
    anomalies = []
    for address, data in issuer_mint_activity.items():
        if data["volume"] > ANOMALY_THRESHOLD:
            anomalies.append({
                "issuer": address,
                "volume": data["volume"],
                "threshold": ANOMALY_THRESHOLD,
                "reason": "Mint count exceeds anomaly threshold",
                "last_active": data["last_active"]
            })
            
            if ALERT_WEBHOOK_URL:
                try:
                    async with httpx.AsyncClient() as client:
                        payload = {}
                        if ALERT_WEBHOOK_TYPE == "slack":
                            payload = {"text": f"⚠️ CertiVax Alert: Issuer {address} flagged for anomalous activity ({data['volume']} mints)."}
                        elif ALERT_WEBHOOK_TYPE == "pagerduty":
                            payload = {
                                "routing_key": os.getenv("PAGERDUTY_ROUTING_KEY", ""),
                                "event_action": "trigger",
                                "payload": {
                                    "summary": f"CertiVax Anomaly: Issuer {address} volume high",
                                    "source": "certivax-analytics",
                                    "severity": "warning"
                                }
                            }
                        await client.post(ALERT_WEBHOOK_URL, json=payload)
                except Exception:
                    pass

    return {"anomalies": anomalies}
