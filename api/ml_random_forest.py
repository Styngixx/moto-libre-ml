import csv
import os
from typing import Any, Dict, List, Optional, Tuple
import numpy as np

COLUMNAS_X = [
    "Kilometraje",
    "AntiguedadMoto",
    "DiasSinMantenimiento",
    "RuidoFrenos",
    "VibracionMotor",
    "HumoEscape",
    "FallaEncendido",
    "PerdidaPotencia",
]

COLUMNA_Y = "FallaVerificada"

ETIQUETAS_CORTAS = {
    "Carburacion / Inyeccion": "Carburación",
    "Desgaste de Frenos": "Frenos",
    "Mantenimiento Preventivo": "Preventivo",
    "Sistema Electrico / Bateria": "Eléctrico",
    "Transmision / Kit de Arrastre": "Transmisión",
}

CHECKLIST_TECNICO = {
    "Desgaste de Frenos": [
        "Medir espesor de pastillas / zapatas y disco.",
        "Verificar nivel y estado del líquido de frenos.",
        "Revisar tensión de cable y purgado de sistema.",
    ],
    "Sistema Electrico / Bateria": [
        "Medir voltaje de batería en reposo y arranque.",
        "Probar regulador rectificador, estator y bujía.",
        "Inspeccionar fusibles, relé de arranque y arnés.",
    ],
    "Carburacion / Inyeccion": [
        "Revisar bujía (color de combustión) y filtro de aire.",
        "Limpiar carburador / inyector y verificar mezcla.",
        "Comprobar compresión y estado de anillos/válvulas.",
    ],
    "Transmision / Kit de Arrastre": [
        "Verificar tensión, lubricación y desgaste de cadena.",
        "Inspeccionar dientes de piñón y catalina.",
        "Revisar embrague, rodamientos y soportes de motor.",
    ],
    "Mantenimiento Preventivo": [
        "Cambio de aceite de motor y limpieza de filtro.",
        "Ajuste general de frenos, luces y presión de llantas.",
        "Lubricación de cables, cadena y revisión de niveles.",
    ],
}


def cargar_datos_fallas() -> Tuple[np.ndarray, List[str]]:
    base_dir = os.path.dirname(os.path.abspath(__file__))
    ruta_repo = os.path.join(base_dir, "data", "DatosFallasMotoLibre.csv")

    if os.path.exists(ruta_repo):
        filas_x: List[List[float]] = []
        etiquetas: List[str] = []
        with open(ruta_repo, "r", encoding="utf-8") as f:
            reader = csv.DictReader(f, delimiter=";")
            for r in reader:
                filas_x.append([float(r[c]) for c in COLUMNAS_X])
                etiquetas.append(str(r[COLUMNA_Y]))
        return np.array(filas_x, dtype=np.float64), etiquetas

    rng = np.random.default_rng(42)
    fallas = list(CHECKLIST_TECNICO.keys())
    filas_x = []
    etiquetas = []
    for i in range(600):
        f_nom = fallas[i % len(fallas)]
        filas_x.append([
            float(rng.integers(5000, 75000)),
            float(rng.integers(1, 12)),
            float(rng.integers(30, 300)),
            1.0 if f_nom == "Desgaste de Frenos" else 0.0,
            1.0 if f_nom == "Transmision / Kit de Arrastre" else 0.0,
            1.0 if f_nom == "Carburacion / Inyeccion" else 0.0,
            1.0 if f_nom == "Sistema Electrico / Bateria" else 0.0,
            1.0 if f_nom in ("Carburacion / Inyeccion", "Transmision / Kit de Arrastre") else 0.0,
        ])
        etiquetas.append(f_nom)
    return np.array(filas_x, dtype=np.float64), etiquetas


class _CARTNode:
    __slots__ = ("feat", "thresh", "left", "right", "probs")

    def __init__(self, feat=None, thresh=None, left=None, right=None, probs=None):
        self.feat = feat
        self.thresh = thresh
        self.left = left
        self.right = right
        self.probs = probs


def _roc_auc_binary(y_true_bin: np.ndarray, y_score: np.ndarray) -> Tuple[np.ndarray, np.ndarray, float]:
    order = np.argsort(-y_score)
    y_true_sorted = y_true_bin[order]
    y_score_sorted = y_score[order]
    distinct_idx = np.where(np.diff(y_score_sorted))[0]
    threshold_idxs = np.r_[distinct_idx, y_true_sorted.size - 1]
    tps = np.cumsum(y_true_sorted)[threshold_idxs]
    fps = 1 + threshold_idxs - tps
    tps = np.r_[0, tps]
    fps = np.r_[0, fps]
    fpr = fps / max(fps[-1], 1)
    tpr = tps / max(tps[-1], 1)
    auc_val = float(np.trapezoid(tpr, fpr)) if hasattr(np, "trapezoid") else float(np.trapz(tpr, fpr))
    return fpr, tpr, auc_val


class MotorRandomForest:
    def __init__(self) -> None:
        X, etiquetas = cargar_datos_fallas()
        self.clases: List[str] = sorted(list(set(etiquetas)))
        clase_to_idx = {c: i for i, c in enumerate(self.clases)}
        y = np.array([clase_to_idx[e] for e in etiquetas], dtype=np.int64)
        self.total_registros = int(len(y))

        rng = np.random.default_rng(42)
        train_idx: List[int] = []
        test_idx: List[int] = []
        for c_idx in range(len(self.clases)):
            idxs = np.where(y == c_idx)[0]
            perm = rng.permutation(idxs)
            n_test = max(1, int(round(len(idxs) * 0.20)))
            test_idx.extend(perm[:n_test].tolist())
            train_idx.extend(perm[n_test:].tolist())

        X_train, y_train = X[train_idx], y[train_idx]
        self.X_test, self.y_test = X[test_idx], y[test_idx]

        self.importancias = np.zeros(len(COLUMNAS_X), dtype=np.float64)
        self.trees: List[_CARTNode] = []
        n_train = len(y_train)

        for _ in range(100):
            boot = rng.integers(0, n_train, size=n_train)
            tree = self._build_tree(X_train[boot], y_train[boot], len(self.clases), 8, 3, rng, 0)
            self.trees.append(tree)

        total_imp = float(np.sum(self.importancias))
        if total_imp > 0:
            self.importancias = self.importancias / total_imp

        self.y_proba = self._predict_proba(self.X_test)
        self.y_pred = np.argmax(self.y_proba, axis=1)

    def _build_tree(self, X_sub: np.ndarray, y_sub: np.ndarray, n_classes: int, max_depth: int, max_features: int, rng: np.random.Generator, depth: int) -> _CARTNode:
        counts = np.bincount(y_sub, minlength=n_classes).astype(np.float64)
        n_samples = len(y_sub)
        probs = counts / max(float(n_samples), 1.0)
        parent_gini = 1.0 - float(np.sum(probs ** 2))

        if depth >= max_depth or n_samples < 4 or np.max(probs) == 1.0:
            return _CARTNode(probs=probs)

        feat_candidates = rng.choice(X_sub.shape[1], size=max_features, replace=False)
        best_gini = parent_gini
        best_feat: Optional[int] = None
        best_thresh: Optional[float] = None

        for f in feat_candidates:
            vals = np.unique(X_sub[:, f])
            if len(vals) <= 1:
                continue
            thresholds = np.quantile(vals, np.linspace(0.1, 0.9, 10)) if len(vals) > 14 else (vals[:-1] + vals[1:]) * 0.5
            for th in thresholds:
                left_mask = X_sub[:, f] <= th
                n_l = int(np.sum(left_mask))
                n_r = n_samples - n_l
                if n_l == 0 or n_r == 0:
                    continue
                c_l = np.bincount(y_sub[left_mask], minlength=n_classes)
                c_r = counts - c_l
                g_l = 1.0 - float(np.sum((c_l / n_l) ** 2))
                g_r = 1.0 - float(np.sum((c_r / n_r) ** 2))
                gini = (n_l * g_l + n_r * g_r) / n_samples
                if gini < best_gini:
                    best_gini = gini
                    best_feat = int(f)
                    best_thresh = float(th)

        if best_feat is None or best_thresh is None:
            return _CARTNode(probs=probs)

        self.importancias[best_feat] += max(0.0, (parent_gini - best_gini) * n_samples)
        left_mask = X_sub[:, best_feat] <= best_thresh
        return _CARTNode(
            feat=best_feat,
            thresh=best_thresh,
            left=self._build_tree(X_sub[left_mask], y_sub[left_mask], n_classes, max_depth, max_features, rng, depth + 1),
            right=self._build_tree(X_sub[~left_mask], y_sub[~left_mask], n_classes, max_depth, max_features, rng, depth + 1),
        )

    def _predict_proba(self, X_in: np.ndarray) -> np.ndarray:
        out = np.zeros((len(X_in), len(self.clases)), dtype=np.float64)
        for i in range(len(X_in)):
            row = X_in[i]
            acc_p = np.zeros(len(self.clases), dtype=np.float64)
            for node in self.trees:
                curr = node
                while curr.probs is None:
                    curr = curr.left if row[curr.feat] <= curr.thresh else curr.right
                acc_p += curr.probs
            out[i] = acc_p / len(self.trees)
        return out

    def obtener_metricas(self) -> Dict[str, Any]:
        acc = float(np.mean(self.y_pred == self.y_test))
        k = len(self.clases)
        cm = np.zeros((k, k), dtype=np.int64)
        for yt, yp in zip(self.y_test, self.y_pred):
            cm[int(yt), int(yp)] += 1

        total = int(cm.sum())
        vp = np.diag(cm)
        fp = cm.sum(axis=0) - vp
        fn = cm.sum(axis=1) - vp
        vn = total - (vp + fp + fn)

        etiquetas_cortas = [ETIQUETAS_CORTAS.get(c, c) for c in self.clases]
        metricas_clases = [
            {
                "clase": clase,
                "etiqueta_corta": etiquetas_cortas[i],
                "vp": int(vp[i]),
                "fp": int(fp[i]),
                "fn": int(fn[i]),
                "vn": int(vn[i]),
            }
            for i, clase in enumerate(self.clases)
        ]

        curvas_roc = []
        aucs = []
        y_bin_all = np.zeros_like(self.y_proba)
        for i, clase in enumerate(self.clases):
            y_bin = (self.y_test == i).astype(np.int64)
            y_bin_all[:, i] = y_bin
            fpr, tpr, roc_auc = _roc_auc_binary(y_bin, self.y_proba[:, i])
            aucs.append(roc_auc)
            curvas_roc.append({
                "clase": clase,
                "etiqueta_corta": etiquetas_cortas[i],
                "auc": round(roc_auc, 4),
                "fpr": [round(float(x), 4) for x in fpr],
                "tpr": [round(float(y), 4) for y in tpr],
            })

        fpr_micro, tpr_micro, auc_micro = _roc_auc_binary(y_bin_all.ravel(), self.y_proba.ravel())
        auc_macro = float(np.mean(aucs))

        orden = np.argsort(self.importancias)[::-1]
        importancia_variables = [
            {
                "variable": str(COLUMNAS_X[idx]),
                "importancia_porcentaje": round(float(self.importancias[idx] * 100), 2),
            }
            for idx in orden
        ]

        return {
            "accuracy": round(acc, 4),
            "accuracy_porcentaje": round(acc * 100, 1),
            "umbral_aprobado": bool(acc >= 0.80),
            "auc_macro": round(auc_macro, 4),
            "auc_micro": round(auc_micro, 4),
            "total_registros": self.total_registros,
            "total_test": int(len(self.y_test)),
            "clases": self.clases,
            "etiquetas_cortas": etiquetas_cortas,
            "matriz_confusion": [[int(val) for val in fila] for fila in cm],
            "metricas_clases": metricas_clases,
            "curvas_roc": curvas_roc,
            "micro_promedio": {
                "auc": round(auc_micro, 4),
                "fpr": [round(float(x), 4) for x in fpr_micro],
                "tpr": [round(float(y), 4) for y in tpr_micro],
            },
            "importancia_variables": importancia_variables,
        }

    def predecir(self, datos: Dict[str, Any]) -> Dict[str, Any]:
        entrada = np.array(
            [[
                float(datos["Kilometraje"]),
                float(datos["AntiguedadMoto"]),
                float(datos["DiasSinMantenimiento"]),
                int(datos["RuidoFrenos"]),
                int(datos["VibracionMotor"]),
                int(datos["HumoEscape"]),
                int(datos["FallaEncendido"]),
                int(datos["PerdidaPotencia"]),
            ]],
            dtype=np.float64,
        )

        probs = self._predict_proba(entrada)[0]
        ranking = sorted(
            zip(self.clases, probs),
            key=lambda item: float(item[1]),
            reverse=True,
        )

        falla_top = str(ranking[0][0])
        prob_top = float(ranking[0][1])

        return {
            "falla_mas_probable": falla_top,
            "confianza_porcentaje": round(prob_top * 100, 1),
            "ranking_probabilidades": [
                {
                    "falla": str(clase),
                    "etiqueta_corta": ETIQUETAS_CORTAS.get(str(clase), str(clase)),
                    "probabilidad": round(float(p) * 100, 1),
                }
                for clase, p in ranking
            ],
            "checklist_tecnico": CHECKLIST_TECNICO.get(falla_top, []),
            "aviso_supervision": (
                "Sugerencia referencial de triaje asistido. "
                "El técnico verifica en inspección física y emite el diagnóstico final."
            ),
        }


_motor_rf_instancia: Optional[MotorRandomForest] = None


def get_motor_rf() -> MotorRandomForest:
    global _motor_rf_instancia
    if _motor_rf_instancia is None:
        _motor_rf_instancia = MotorRandomForest()
    return _motor_rf_instancia