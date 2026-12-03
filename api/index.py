import io
import os
import sys
from typing import Optional
from fastapi import APIRouter, FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

# Permite importar ml_kmeans y ml_random_forest tanto en local como en Vercel
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from ml_kmeans import (
    analizar_kmeans,
    exportar_csv_anonimizado,
    obtener_datos_codo,
)
from ml_random_forest import get_motor_rf

app = FastAPI(
    title="MotoLibre ML & Analytics API",
    description="API Serverless de Machine Learning (K-Means y Random Forest) para MotoLibre",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

router = APIRouter(prefix="/api")


class NuevoClienteKMeans(BaseModel):
    Placa: str = Field(default="ABC-123", max_length=15)
    Kilometraje: float = Field(default=18450, ge=0, le=90000)
    AntiguedadMoto: float = Field(default=4, ge=0, le=18)
    VisitasAnuales: float = Field(default=4, ge=1, le=12)
    GastoPromedio: float = Field(default=145, ge=50, le=1500)
    DiasUltimaVisita: float = Field(default=45, ge=1, le=365)


class KMeansAnalyzeRequest(BaseModel):
    k: int = Field(default=3, ge=2, le=10)
    nuevo_cliente: Optional[NuevoClienteKMeans] = None


class TriajePredictRequest(BaseModel):
    Kilometraje: float = Field(default=18450, ge=0, le=90000)
    AntiguedadMoto: float = Field(default=4, ge=0, le=18)
    DiasSinMantenimiento: float = Field(default=160, ge=1, le=365)
    RuidoFrenos: int = Field(default=1, ge=0, le=1)
    VibracionMotor: int = Field(default=0, ge=0, le=1)
    HumoEscape: int = Field(default=0, ge=0, le=1)
    FallaEncendido: int = Field(default=0, ge=0, le=1)
    PerdidaPotencia: int = Field(default=0, ge=0, le=1)


@router.get("/health")
def health_check():
    return {"status": "ok", "service": "MotoLibre ML API"}


@router.get("/kmeans/elbow")
def kmeans_elbow():
    return obtener_datos_codo()


@router.post("/kmeans/analyze")
def kmeans_analyze(payload: KMeansAnalyzeRequest):
    cliente_dict = payload.nuevo_cliente.model_dump() if payload.nuevo_cliente else None
    return analizar_kmeans(k=payload.k, nuevo_cliente=cliente_dict)


@router.get("/kmeans/export-csv")
def kmeans_export_csv(k: int = Query(default=3, ge=2, le=10)):
    csv_text = exportar_csv_anonimizado(k=k)
    return StreamingResponse(
        io.StringIO(csv_text),
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=Segmentacion_Anonima_K{k}_MotoLibre.csv"
        },
    )


@router.get("/rf/metrics")
def rf_metrics():
    motor = get_motor_rf()
    return motor.obtener_metricas()


@router.post("/rf/predict")
def rf_predict(payload: TriajePredictRequest):
    motor = get_motor_rf()
    return motor.predecir(payload.model_dump())


app.include_router(router)