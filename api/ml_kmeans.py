import os

os.environ["LOKY_MAX_CPU_COUNT"] = "1"
os.environ["OMP_NUM_THREADS"] = "1"

import io
from typing import Any, Dict, List, Optional
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

COLUMNAS = [
    "Edad",
    "Kilometraje",
    "AntiguedadMoto",
    "VisitasAnuales",
    "GastoPromedio",
    "DiasUltimaVisita",
]

RANGOS = {
    "Edad": (18, 70),
    "Kilometraje": (0, 90000),
    "AntiguedadMoto": (0, 18),
    "VisitasAnuales": (1, 12),
    "GastoPromedio": (50, 1500),
    "DiasUltimaVisita": (1, 365),
}


def _generar_dataset_clientes_sintetico(ruta_destino: str, n: int = 120, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    filas = []
    for i in range(n):
        perfil = i % 4
        if perfil == 0:
            edad = int(rng.integers(22, 38))
            km = int(rng.integers(35000, 88000))
            antig = int(rng.integers(2, 8))
            visitas = int(rng.integers(7, 12))
            gasto = float(np.round(rng.uniform(110, 290), 1))
            dias = int(rng.integers(5, 45))
        elif perfil == 1:
            edad = int(rng.integers(32, 62))
            km = int(rng.integers(45000, 89000))
            antig = int(rng.integers(8, 17))
            visitas = int(rng.integers(3, 7))
            gasto = float(np.round(rng.uniform(450, 1350), 1))
            dias = int(rng.integers(20, 110))
        elif perfil == 2:
            edad = int(rng.integers(25, 55))
            km = int(rng.integers(12000, 50000))
            antig = int(rng.integers(3, 12))
            visitas = int(rng.integers(1, 3))
            gasto = float(np.round(rng.uniform(80, 260), 1))
            dias = int(rng.integers(190, 360))
        else:
            edad = int(rng.integers(24, 50))
            km = int(rng.integers(4000, 32000))
            antig = int(rng.integers(1, 6))
            visitas = int(rng.integers(3, 6))
            gasto = float(np.round(rng.uniform(120, 340), 1))
            dias = int(rng.integers(25, 120))

        filas.append([
            f"CLI-ANON-{i + 1:03d}",
            edad,
            km,
            antig,
            visitas,
            gasto,
            dias,
        ])

    df = pd.DataFrame(filas, columns=["cliente_id_anonimo"] + COLUMNAS)
    try:
        df.to_csv(ruta_destino, sep=";", index=False)
    except OSError:
        pass
    return df


def cargar_dataset_clientes() -> pd.DataFrame:
    base_dir = os.path.dirname(os.path.abspath(__file__))
    ruta_repo = os.path.join(base_dir, "data", "DatosMotoLibre.csv")
    ruta_tmp = "/tmp/DatosMotoLibre.csv"

    if os.path.exists(ruta_repo):
        df = pd.read_csv(ruta_repo, sep=";")
    elif os.path.exists(ruta_tmp):
        df = pd.read_csv(ruta_tmp, sep=";")
    else:
        df = _generar_dataset_clientes_sintetico(ruta_tmp)

    if "cliente_id_anonimo" not in df.columns:
        df.insert(0, "cliente_id_anonimo", [f"CLI-ANON-{i + 1:03d}" for i in range(len(df))])

    return df


def obtener_datos_codo() -> Dict[str, Any]:
    df = cargar_dataset_clientes()
    X = df[COLUMNAS].copy()
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    max_k = min(10, max(2, len(df) - 1))
    rango_k = list(range(1, max_k + 1))
    inercias: List[float] = []
    siluetas: List[Optional[float]] = []

    for k in rango_k:
        km = KMeans(n_clusters=k, random_state=42, n_init=10)
        labels = km.fit_predict(X_scaled)
        inercias.append(round(float(km.inertia_), 2))
        if k >= 2:
            sil = float(silhouette_score(X_scaled, labels))
            siluetas.append(round(sil, 4))
        else:
            siluetas.append(None)

    return {
        "total_clientes": int(len(df)),
        "k": [int(k) for k in rango_k],
        "inercias": inercias,
        "siluetas": siluetas,
    }


def analizar_kmeans(k: int, nuevo_cliente: Optional[Dict[str, float]] = None) -> Dict[str, Any]:
    df = cargar_dataset_clientes()
    k = min(k, max(2, len(df) - 1))
    X = df[COLUMNAS].copy()

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    modelo = KMeans(n_clusters=k, random_state=42, n_init=10)
    clusters = modelo.fit_predict(X_scaled)
    df["Cluster"] = clusters

    sil_score = float(silhouette_score(X_scaled, clusters))

    pca = PCA(n_components=2, random_state=42)
    X_pca = pca.fit_transform(X_scaled)
    centroides_pca = pca.transform(modelo.cluster_centers_)

    conteos = df["Cluster"].value_counts().sort_index()
    conteo_clusters = [
        {"cluster": int(c), "cantidad": int(cnt)}
        for c, cnt in conteos.items()
    ]

    promedios_df = df.groupby("Cluster")[COLUMNAS].mean().round(1)
    promedios_clusters = []
    for cluster_id, row in promedios_df.iterrows():
        item: Dict[str, Any] = {"cluster": int(cluster_id)}
        for col in COLUMNAS:
            item[col] = float(row[col])
        promedios_clusters.append(item)

    centroides_normalizados = [
        [round(float(val), 3) for val in centro]
        for centro in modelo.cluster_centers_
    ]

    centroides_inv = scaler.inverse_transform(modelo.cluster_centers_)
    centroides_reales = []
    for idx, centro in enumerate(centroides_inv):
        item_real: Dict[str, Any] = {"cluster": int(idx)}
        for col_idx, col_name in enumerate(COLUMNAS):
            item_real[col_name] = round(float(centro[col_idx]), 1)
        centroides_reales.append(item_real)

    puntos_pca = [
        {
            "x": round(float(X_pca[i, 0]), 4),
            "y": round(float(X_pca[i, 1]), 4),
            "cluster": int(clusters[i]),
            "cliente_id_anonimo": str(df.iloc[i]["cliente_id_anonimo"]),
        }
        for i in range(len(df))
    ]

    centroides_pca_list = [
        {
            "x": round(float(centroides_pca[i, 0]), 4),
            "y": round(float(centroides_pca[i, 1]), 4),
            "cluster": int(i),
        }
        for i in range(k)
    ]

    resultado: Dict[str, Any] = {
        "k": int(k),
        "total_clientes": int(len(df)),
        "silhouette_score": round(sil_score, 4),
        "varianza_explicada_pca": [
            round(float(v * 100), 2) for v in pca.explained_variance_ratio_
        ],
        "conteo_clusters": conteo_clusters,
        "promedios_clusters": promedios_clusters,
        "centroides_normalizados": centroides_normalizados,
        "centroides_reales": centroides_reales,
        "puntos_pca": puntos_pca,
        "centroides_pca": centroides_pca_list,
        "evaluacion_nuevo_cliente": None,
    }

    if nuevo_cliente is not None:
        fila_df = pd.DataFrame(
            [[float(nuevo_cliente[col]) for col in COLUMNAS]],
            columns=COLUMNAS,
        )
        nuevo_scaled = scaler.transform(fila_df)
        cluster_predicho = int(modelo.predict(nuevo_scaled)[0])
        nuevo_pca = pca.transform(nuevo_scaled)[0]
        distancias = modelo.transform(nuevo_scaled)[0]

        distancias_list = [
            {
                "cluster": int(i),
                "distancia": round(float(dist), 3),
                "es_menor": bool(i == cluster_predicho),
            }
            for i, dist in enumerate(distancias)
        ]

        grupo = df[df["Cluster"] == cluster_predicho]
        prom_global = df[COLUMNAS].mean()

        if float(grupo["DiasUltimaVisita"].mean()) > float(prom_global["DiasUltimaVisita"]) * 1.5:
            accion = "CLIENTE INACTIVO: enviar campaña de reactivación (descuento por WhatsApp)"
            etiqueta_segmento = "Inactivo / Riesgo de Abandono"
        elif float(grupo["GastoPromedio"].mean()) > float(prom_global["GastoPromedio"]) * 1.3:
            accion = "MOTO ANTIGUA / ALTO GASTO: ofrecer revisión preventiva y presupuesto anticipado"
            etiqueta_segmento = "Alto Ticket / Mantenimiento Mayor"
        elif float(grupo["VisitasAnuales"].mean()) > float(prom_global["VisitasAnuales"]) * 1.3:
            accion = "USO INTENSIVO: ofrecer plan de mantenimiento mensual (cliente frecuente)"
            etiqueta_segmento = "Frecuente / Uso Intensivo"
        else:
            accion = "CLIENTE REGULAR: recordatorio de mantenimiento según kilometraje"
            etiqueta_segmento = "Regular / Preventivo Estándar"

        perfil_cluster = {
            "Edad": round(float(grupo["Edad"].mean()), 1),
            "Kilometraje": round(float(grupo["Kilometraje"].mean()), 0),
            "AntiguedadMoto": round(float(grupo["AntiguedadMoto"].mean()), 1),
            "VisitasAnuales": round(float(grupo["VisitasAnuales"].mean()), 1),
            "GastoPromedio": round(float(grupo["GastoPromedio"].mean()), 1),
            "DiasUltimaVisita": round(float(grupo["DiasUltimaVisita"].mean()), 0),
        }

        resultado["evaluacion_nuevo_cliente"] = {
            "cluster_predicho": cluster_predicho,
            "etiqueta_segmento": etiqueta_segmento,
            "coordenadas_pca_cliente": {
                "x": round(float(nuevo_pca[0]), 4),
                "y": round(float(nuevo_pca[1]), 4),
            },
            "distancias_centroides": distancias_list,
            "perfil_cluster": perfil_cluster,
            "accion_recomendada": accion,
        }

    return resultado


def exportar_csv_anonimizado(k: int) -> str:
    df = cargar_dataset_clientes()
    k = min(k, max(2, len(df) - 1))
    X = df[COLUMNAS].copy()
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    modelo = KMeans(n_clusters=k, random_state=42, n_init=10)
    df["Cluster"] = modelo.fit_predict(X_scaled)

    cols_export = ["cliente_id_anonimo"] + COLUMNAS + ["Cluster"]
    buffer = io.StringIO()
    df[cols_export].to_csv(buffer, sep=";", index=False)
    return buffer.getvalue()
