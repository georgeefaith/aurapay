from fastapi import APIRouter
import os
import httpx
from pydantic import BaseModel
from typing import List

router = APIRouter()

BACKEND_URL = os.getenv("BACKEND_URL", "http://backend:4000")

class BatchVerifyRequest(BaseModel):
    wallets: List[str]

@router.post("/verify")
async def batch_verify(payload: BatchVerifyRequest):
    results = {}
    async with httpx.AsyncClient() as client:
        for wallet in payload.wallets:
            try:
                url = f"{BACKEND_URL}/v1/verify/{wallet}"
                res = await client.get(url, timeout=5.0, follow_redirects=True)
                if res.status_code == 200:
                    data = res.json()
                    results[wallet] = {
                        "verified": data.get("verified", False),
                        "count": data.get("count", 0),
                        "records": data.get("records", []),
                        "error": None
                    }
                else:
                    results[wallet] = {
                        "verified": False,
                        "error": f"Backend returned status {res.status_code}"
                    }
            except Exception as e:
                results[wallet] = {
                    "verified": False,
                    "error": f"Connection error: {str(e)}"
                }
    return {"results": results}
