import csv
import io
import os
from typing import Any, Dict, List, Optional, Tuple
import numpy as np

COLUMNAS = [
    "Kilometraje",
    "AntiguedadMoto",
    "VisitasAnuales",
    "GastoPromedio",
    "DiasUltimaVisita",
]

_CACHE_DATASET: Optional[Tuple[List[str], np.ndarray]] = None


def _generar_dataset_clientes_sintetico(ruta_destino: str, n: int = 810, seed: int = 42) -> Tuple[List[str], np.ndarray]:
    rng = np.random.default_rng(seed)
    ids: List[str] = []
    filas: List[List[float]] = []

    for i in range(n):
        perfil = i % 3
        if perfil == 0:
            # Cluster 0: Preventivo / Unidad Nueva o Reciente (incluye motos con poco km/días)
            km = float(np.clip(rng.normal(12000, 11500), 500, 52000))
            antig = float(np.clip(rng.normal(2.4, 1.7), 0, 8))
            visitas = float(np.clip(rng.normal(2.5, 1.5), 1, 7))
            gasto = float(np.clip(rng.normal(175, 90), 50, 520))
            dias = float(np.clip(rng.normal(30, 28), 0, 125))
        elif perfil == 1:
            # Cluster 1: Uso Intensivo / Alta Frecuencia & Ocasional
            km = float(np.clip(rng.normal(52000, 17500), 14000, 89500))
            antig = float(np.clip(rng.normal(5.2, 2.5), 1, 13))
            visitas = float(np.clip(rng.normal(8.2, 2.2), 2, 12))
            gasto = float(np.clip(rng.normal(275, 130), 65, 740))
            dias = float(np.clip(rng.normal(145, 80), 10, 360))
        else:
            # Cluster 2: Moto Antigua / Alto Ticket
            km = float(np.clip(rng.normal(63000, 16500), 18000, 90000))
            antig = float(np.clip(rng.normal(10.8, 2.8), 4, 18))
            visitas = float(np.clip(rng.normal(5.0, 2.1), 1, 11))
            gasto = float(np.clip(rng.normal(790, 280), 210, 1490))
            dias = float(np.clip(rng.normal(110, 68), 5, 320))

        ids.append(f"CLI-ANON-{i + 1:03d}")
        filas.append([km, antig, visitas, gasto, dias])

    try:
        os.makedirs(os.path.dirname(ruta_destino), exist_ok=True)
        with open(ruta_destino, "w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f, delimiter=";")
            writer.writerow(["cliente_id_anonimo"] + COLUMNAS)
            for cid, vals in zip(ids, filas):
                writer.writerow([cid] + vals)
    except OSError:
        pass

    return ids, np.array(filas, dtype=np.float64)


def cargar_dataset_clientes() -> Tuple[List[str], np.ndarray]:
    global _CACHE_DATASET
    if _CACHE_DATASET is not None:
        return _CACHE_DATASET

    base_dir = os.path.dirname(os.path.abspath(__file__))
    ruta_repo = os.path.join(base_dir, "data", "DatosMotoLibre_v5.csv")
    ruta_tmp = "/tmp/DatosMotoLibre_v5.csv"

    ruta_usar = ruta_repo if os.path.exists(ruta_repo) else (ruta_tmp if os.path.exists(ruta_tmp) else None)
    if ruta_usar is None:
        _CACHE_DATASET = _generar_dataset_clientes_sintetico(ruta_tmp, n=810)
        return _CACHE_DATASET

    ids: List[str] = []
    filas: List[List[float]] = []
    with open(ruta_usar, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f, delimiter=";")
        for idx, row in enumerate(reader):
            cid = row.get("cliente_id_anonimo") or f"CLI-ANON-{idx + 1:03d}"
            ids.append(cid)
            filas.append([float(row[c]) for c in COLUMNAS])

    _CACHE_DATASET = (ids, np.array(filas, dtype=np.float64))
    return _CACHE_DATASET


def _kmeans_fit(X_s: np.ndarray, k: int, seed: int = 42, n_init: int = 10, max_iter: int = 100) -> Tuple[np.ndarray, np.ndarray, float]:
    rng = np.random.default_rng(seed)
    n = X_s.shape[0]
    best_inertia = np.inf
    best_labels = np.zeros(n, dtype=np.int64)
    best_centers = np.zeros((k, X_s.shape[1]), dtype=np.float64)

    for _ in range(n_init):
        centers = np.empty((k, X_s.shape[1]), dtype=np.float64)
        centers[0] = X_s[int(rng.integers(0, n))]
        for c in range(1, k):
            d2 = np.min(((X_s[:, None, :] - centers[None, :c, :]) ** 2).sum(axis=2), axis=1)
            probs = d2 / np.maximum(d2.sum(), 1e-12)
            centers[c] = X_s[int(rng.choice(n, p=probs))]

        for _ in range(max_iter):
            dists = ((X_s[:, None, :] - centers[None, :, :]) ** 2).sum(axis=2)
            labels = np.argmin(dists, axis=1)
            new_centers = np.array([
                X_s[labels == j].mean(axis=0) if np.any(labels == j) else centers[j]
                for j in range(k)
            ])
            if np.allclose(centers, new_centers, atol=1e-6):
                centers = new_centers
                break
            centers = new_centers

        dists = ((X_s[:, None, :] - centers[None, :, :]) ** 2).sum(axis=2)
        labels = np.argmin(dists, axis=1)
        inertia = float(np.sum(np.min(dists, axis=1)))
        if inertia < best_inertia:
            best_inertia = inertia
            best_labels = labels
            best_centers = centers

    return best_labels, best_centers, best_inertia


def _silhouette_score(X_s: np.ndarray, labels: np.ndarray) -> float:
    n = X_s.shape[0]
    unique_labels = np.unique(labels)
    if len(unique_labels) < 2 or len(unique_labels) >= n:
        return 0.0
    diff = X_s[:, None, :] - X_s[None, :, :]
    dist_mat = np.sqrt(np.sum(diff ** 2, axis=2))
    s_vals = np.zeros(n, dtype=np.float64)
    for i in range(n):
        c_i = labels[i]
        same_mask = labels == c_i
        same_count = int(np.sum(same_mask))
        a_i = float(np.sum(dist_mat[i, same_mask]) / (same_count - 1)) if same_count > 1 else 0.0
        b_i = np.inf
        for c_other in unique_labels:
            if c_other == c_i:
                continue
            other_mask = labels == c_other
            if np.any(other_mask):
                b_i = min(b_i, float(np.mean(dist_mat[i, other_mask])))
        denom = max(a_i, b_i)
        s_vals[i] = (b_i - a_i) / denom if denom > 0 else 0.0
    return float(np.mean(s_vals))


def obtener_datos_codo() -> Dict[str, Any]:
    _, X = cargar_dataset_clientes()
    mean = X.mean(axis=0)
    std = np.where(X.std(axis=0) == 0, 1.0, X.std(axis=0))
    X_scaled = (X - mean) / std

    max_k = min(8, max(2, len(X) - 1))
    rango_k = list(range(1, max_k + 1))
    inercias: List[float] = []
    siluetas: List[Optional[float]] = []

    for k in rango_k:
        labels, _, inertia = _kmeans_fit(X_scaled, k=k)
        inercias.append(round(inertia, 2))
        if k >= 2:
            siluetas.append(round(_silhouette_score(X_scaled, labels), 4))
        else:
            siluetas.append(None)

    return {
        "total_clientes": int(len(X)),
        "k": rango_k,
        "inercias": inercias,
        "siluetas": siluetas,
    }


def analizar_kmeans(k: int, nuevo_cliente: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    ids, X = cargar_dataset_clientes()
    k = min(k, max(2, len(X) - 1))

    mean = X.mean(axis=0)
    std = np.where(X.std(axis=0) == 0, 1.0, X.std(axis=0))
    X_scaled = (X - mean) / std

    clusters, centers_scaled, _ = _kmeans_fit(X_scaled, k=k)
    sil_score = _silhouette_score(X_scaled, clusters)

    X_centered = X_scaled - X_scaled.mean(axis=0)
    _, S, Vt = np.linalg.svd(X_centered, full_matrices=False)
    components = Vt[:2]
    X_pca = X_centered @ components.T
    centroides_pca = (centers_scaled - X_scaled.mean(axis=0)) @ components.T
    var_ratio = (S ** 2) / np.maximum(np.sum(S ** 2), 1e-12)

    conteo_clusters = [
        {"cluster": int(c), "cantidad": int(np.sum(clusters == c))}
        for c in range(k)
    ]

    promedios_clusters = []
    for c in range(k):
        mask = clusters == c
        medias = X[mask].mean(axis=0) if np.any(mask) else mean
        item: Dict[str, Any] = {"cluster": int(c)}
        for idx, col in enumerate(COLUMNAS):
            item[col] = round(float(medias[idx]), 1)
        promedios_clusters.append(item)

    centroides_normalizados = [
        [round(float(val), 3) for val in centro]
        for centro in centers_scaled
    ]

    centroides_inv = centers_scaled * std + mean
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
            "cliente_id_anonimo": ids[i],
        }
        for i in range(len(X))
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
        "total_clientes": int(len(X)),
        "silhouette_score": round(sil_score, 4),
        "varianza_explicada_pca": [
            round(float(var_ratio[0] * 100), 2),
            round(float(var_ratio[1] * 100), 2),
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
        placa = str(nuevo_cliente.get("Placa") or "ABC-123").strip().upper()
        fila = np.array([float(nuevo_cliente[col]) for col in COLUMNAS], dtype=np.float64)
        nuevo_scaled = (fila - mean) / std
        distancias = np.sqrt(np.sum((centers_scaled - nuevo_scaled[None, :]) ** 2, axis=1))
        cluster_predicho = int(np.argmin(distancias))
        nuevo_pca = (nuevo_scaled - X_scaled.mean(axis=0)) @ components.T

        distancias_list = [
            {
                "cluster": int(i),
                "distancia": round(float(dist), 3),
                "es_menor": bool(i == cluster_predicho),
            }
            for i, dist in enumerate(distancias)
        ]

        grupo = X[clusters == cluster_predicho] if np.any(clusters == cluster_predicho) else X
        prom_global = X.mean(axis=0)
        prom_grupo = grupo.mean(axis=0)

        if float(prom_grupo[4]) > float(prom_global[4]) * 1.5:
            accion = "CLIENTE INACTIVO: enviar campaña de reactivación (descuento por WhatsApp)"
            etiqueta_segmento = "Inactivo / Riesgo de Abandono"
        elif float(prom_grupo[3]) > float(prom_global[3]) * 1.3:
            accion = "MOTO ANTIGUA / ALTO GASTO: ofrecer revisión preventiva y presupuesto anticipado"
            etiqueta_segmento = "Alto Ticket / Mantenimiento Mayor"
        elif float(prom_grupo[2]) > float(prom_global[2]) * 1.3:
            accion = "USO INTENSIVO: ofrecer plan de mantenimiento mensual (cliente frecuente)"
            etiqueta_segmento = "Frecuente / Uso Intensivo"
        else:
            accion = "CLIENTE REGULAR: recordatorio de mantenimiento según kilometraje"
            etiqueta_segmento = "Regular / Preventivo Estándar"

        perfil_cluster = {
            "Kilometraje": round(float(prom_grupo[0]), 0),
            "AntiguedadMoto": round(float(prom_grupo[1]), 1),
            "VisitasAnuales": round(float(prom_grupo[2]), 1),
            "GastoPromedio": round(float(prom_grupo[3]), 1),
            "DiasUltimaVisita": round(float(prom_grupo[4]), 0),
        }

        resultado["evaluacion_nuevo_cliente"] = {
            "placa": placa,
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
    ids, X = cargar_dataset_clientes()
    k = min(k, max(2, len(X) - 1))
    mean = X.mean(axis=0)
    std = np.where(X.std(axis=0) == 0, 1.0, X.std(axis=0))
    X_scaled = (X - mean) / std
    clusters, _, _ = _kmeans_fit(X_scaled, k=k)

    buffer = io.StringIO()
    writer = csv.writer(buffer, delimiter=";")
    writer.writerow(["cliente_id_anonimo"] + COLUMNAS + ["Cluster"])
    for i in range(len(X)):
        writer.writerow([ids[i]] + [round(float(v), 2) for v in X[i]] + [int(clusters[i])])
    return buffer.getvalue()