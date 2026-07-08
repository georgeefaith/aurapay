from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import analytics, batch

app = FastAPI(
    title="CertiVax Analytics Service",
    description="Analytics and batch verification service for CertiVax on Stellar",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analytics.router, prefix="/analytics", tags=["analytics"])
app.include_router(batch.router, prefix="/batch", tags=["batch"])

@app.get("/health")
def health_check():
    return {"status": "OK"}
