from fastapi.testclient import TestClient
from main import app
import pytest

client = TestClient(app)

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "OK"}

def test_analytics_rates():
    response = client.get("/analytics/rates")
    assert response.status_code == 200
    assert "rates" in response.json()
    assert len(response.json()["rates"]) > 0

def test_analytics_issuers():
    response = client.get("/analytics/issuers")
    assert response.status_code == 200
    assert "GBISSUER..." in response.json()

def test_analytics_anomalies():
    response = client.get("/analytics/anomalies")
    assert response.status_code == 200
    assert "anomalies" in response.json()
    anomalies = response.json()["anomalies"]
    assert len(anomalies) > 0
    assert anomalies[0]["issuer"] == "GBSUSPICIOUS..."

def test_batch_verify(monkeypatch):
    class MockResponse:
        status_code = 200
        def json(self):
            return {"verified": True, "count": 1, "records": [{"vaccine": "COVID-19"}]}

    async def mock_get(*args, **kwargs):
        return MockResponse()

    import httpx
    monkeypatch.setattr(httpx.AsyncClient, "get", mock_get)

    response = client.post("/batch/verify", json={"wallets": ["GBPATIENT..."]})
    assert response.status_code == 200
    results = response.json()["results"]
    assert "GBPATIENT..." in results
    assert results["GBPATIENT..."]["verified"] is True
