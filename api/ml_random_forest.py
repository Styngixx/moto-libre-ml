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

CLASES_ORDENADAS = [
    "Carburacion / Inyeccion",
    "Desgaste de Frenos",
    "Mantenimiento Preventivo",
    "Sistema Electrico / Bateria",
    "Transmision / Kit de Arrastre",
]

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


def generar_dataset_simulado(ruta_csv: str, n: int = 600, semilla: int = 42) -> Tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(semilla)
    probs = [0.22, 0.24, 0.16, 0.20, 0.18]
    X_list: List[List[float]] = []
    y_list: List[int] = []

    for _ in range(n):
        c_idx = int(rng.choice(len(CLASES_ORDENADAS), p=probs))
        falla = CLASES_ORDENADAS[c_idx]

        if falla == "Desgaste de Frenos":
            km = float(rng.integers(14000, 65000))
            antig = float(rng.integers(2, 12))
            dias = float(rng.integers(90, 300))
            ruido = float(rng.choice([0, 1], p=[0.05, 0.95]))
            vib = float(rng.choice([0, 1], p=[0.80, 0.20]))
            humo = float(rng.choice([0, 1], p=[0.95, 0.05]))
            enc = float(rng.choice([0, 1], p=[0.92, 0.08]))
            pot = float(rng.choice([0, 1], p=[0.88, 0.12]))
        elif falla == "Sistema Electrico / Bateria":
            km = float(rng.integers(8000, 72000))
            antig = float(rng.integers(2, 14))
            dias = float(rng.integers(70, 320))
            ruido = float(rng.choice([0, 1], p=[0.92, 0.08]))
            vib = float(rng.choice([0, 1], p=[0.88, 0.12]))
            humo = float(rng.choice([0, 1], p=[0.95, 0.05]))
            enc = float(rng.choice([0, 1], p=[0.05, 0.95]))
            pot = float(rng.choice([0, 1], p=[0.78, 0.22]))
        elif falla == "Carburacion / Inyeccion":
            km = float(rng.integers(20000, 85000))
            antig = float(rng.integers(3, 16))
            dias = float(rng.integers(120, 360))
            ruido = float(rng.choice([0, 1], p=[0.90, 0.10]))
            vib = float(rng.choice([0, 1], p=[0.70, 0.30]))
            humo = float(rng.choice([0, 1], p=[0.10, 0.90]))
            enc = float(rng.choice([0, 1], p=[0.65, 0.35]))
            pot = float(rng.choice([0, 1], p=[0.08, 0.92]))
        elif falla == "Transmision / Kit de Arrastre":
            km = float(rng.integers(22000, 85000))
            antig = float(rng.integers(3, 15))
            dias = float(rng.integers(110, 340))
            ruido = float(rng.choice([0, 1], p=[0.82, 0.18]))
            vib = float(rng.choice([0, 1], p=[0.05, 0.95]))
            humo = float(rng.choice([0, 1], p=[0.94, 0.06]))
            enc = float(rng.choice([0, 1], p=[0.92, 0.08]))
            pot = float(rng.choice([0, 1], p=[0.50, 0.50]))
        else:
            km = float(rng.integers(1000, 22000))
            antig = float(rng.integers(0, 5))
            dias = float(rng.integers(30, 150))
            ruido = float(rng.choice([0, 1], p=[0.95, 0.05]))
            vib = float(rng.choice([0, 1], p=[0.95, 0.05]))
            humo = float(rng.choice([0, 1], p=[0.97, 0.03]))
            enc = float(rng.choice([0, 1], p=[0.95, 0.05]))
            pot = float(rng.choice([0, 1], p=[0.94, 0.06]))

        X_list.append([km, antig, dias, ruido, vib, humo, enc, pot])
        y_list.append(c_idx)

    try:
        with open(ruta_csv, "w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f, delimiter=";")
            writer.writerow(COLUMNAS_X + [COLUMNA_Y])
            for row, c_idx in zip(X_list, y_list):
                writer.writerow([int(v) for v in row] + [CLASES_ORDENADAS[c_idx]])
    except OSError:
        pass

    return np.array(X_list, dtype=np.float64), np.array(y_list, dtype=np.int64)


def cargar_datos_fallas() -> Tuple[np.ndarray, np.ndarray]:
    base_dir = os.path.dirname(os.path.abspath(__file__))
    ruta_repo = os.path.join(base_dir, "data", "DatosFallasMotoLibre.csv")
    ruta_tmp = "/tmp/DatosFallasMotoLibre.csv"

    ruta_usar = ruta_repo if os.path.exists(ruta_repo) else (ruta_tmp if os.path.exists(ruta_tmp) else None)
    if ruta_usar is None:
        return generar_dataset_simulado(ruta_tmp)

    X_list: List[List[float]] = []
    y_list: List[int] = []
    with open(ruta_usar, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f, delimiter=";")
        for row in reader:
            clase_str = row[COLUMNA_Y].strip()
            if clase_str not in CLASES_ORDENADAS:
                continue
            X_list.append([float(row[c]) for c in COLUMNAS_X])
            y_list.append(CLASES_ORDENADAS.index(clase_str))

    return np.array(X_list, dtype=np.float64), np.array(y_list, dtype=np.int64)


class _ArbolDecisionNumpy:
    def __init__(self, n_clases: int, max_depth: int = 7, min_samples_split: int = 4, max_features: int = 3) -> None:
        self.n_clases = n_clases
        self.max_depth = max_depth
        self.min_samples_split = min_samples_split
        self.max_features = max_features
        self.importances = np.zeros(len(COLUMNAS_X), dtype=np.float64)
        self.tree: Any = None

    def _gini(self, counts: np.ndarray, total: int) -> float:
        if total == 0:
            return 0.0
        p = counts / total
        return float(1.0 - np.sum(p * p))

    def _build(self, X: np.ndarray, y: np.ndarray, depth: int, rng: np.random.Generator) -> Dict[str, Any]:
        n = len(y)
        counts = np.bincount(y, minlength=self.n_clases)
        proba = counts / max(n, 1)

        if depth >= self.max_depth or n < self.min_samples_split or int(np.max(counts)) == n:
            return {"leaf": True, "proba": proba}

        parent_gini = self._gini(counts, n)
        best_gain = 0.0
        best_feat = -1
        best_thresh = 0.0
        best_left_mask = None

        feats = rng.choice(X.shape[1], size=min(self.max_features, X.shape[1]), replace=False)
        for f in feats:
            col = X[:, f]
            uniq = np.unique(col)
            if len(uniq) <= 1:
                continue
            if len(uniq) > 12:
                thresholds = np.unique(np.quantile(col, np.linspace(0.1, 0.9, 9)))
            else:
                thresholds = (uniq[:-1] + uniq[1:]) / 2.0

            for th in thresholds:
                left_mask = col <= th
                n_l = int(np.sum(left_mask))
                n_r = n - n_l
                if n_l == 0 or n_r == 0:
                    continue
                c_l = np.bincount(y[left_mask], minlength=self.n_clases)
                c_r = counts - c_l
                gain = parent_gini - (n_l / n) * self._gini(c_l, n_l) - (n_r / n) * self._gini(c_r, n_r)
                if gain > best_gain:
                    best_gain = gain
                    best_feat = int(f)
                    best_thresh = float(th)
                    best_left_mask = left_mask

        if best_feat == -1 or best_left_mask is None:
            return {"leaf": True, "proba": proba}

        self.importances[best_feat] += best_gain * n
        return {
            "leaf": False,
            "feat": best_feat,
            "thresh": best_thresh,
            "left": self._build(X[best_left_mask], y[best_left_mask], depth + 1, rng),
            "right": self._build(X[~best_left_mask], y[~best_left_mask], depth + 1, rng),
        }

    def fit(self, X: np.ndarray, y: np.ndarray, rng: np.random.Generator) -> None:
        self.importances = np.zeros(X.shape[1], dtype=np.float64)
        self.tree = self._build(X, y, 0, rng)

    def _predict_one(self, row: np.ndarray) -> np.ndarray:
        node = self.tree
        while not node["leaf"]:
            if row[node["feat"]] <= node["thresh"]:
                node = node["left"]
            else:
                node = node["right"]
        return node["proba"]

    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        out = np.zeros((X.shape[0], self.n_clases), dtype=np.float64)
        for i in range(X.shape[0]):
            out[i] = self._predict_one(X[i])
        return out


def _calcular_roc_binaria(y_true_bin: np.ndarray, y_score: np.ndarray) -> Tuple[List[float], List[float], float]:
    order = np.argsort(-y_score, kind="mergesort")
    y_t = y_true_bin[order]
    y_s = y_score[order]

    P = float(np.sum(y_t == 1))
    N = float(np.sum(y_t == 0))
    if P == 0 or N == 0:
        return [0.0, 1.0], [0.0, 1.0], 0.5

    distinct_idx = np.where(np.diff(y_s))[0]
    thresh_idx = np.r_[distinct_idx, y_t.size - 1]

    tps = np.r_[0.0, np.cumsum(y_t)[thresh_idx]]
    fps = np.r_[0.0, (1 + thresh_idx) - tps[1:]]

    fpr = fps / N
    tpr = tps / P
    area = float(np.trapezoid(tpr, fpr) if hasattr(np, "trapezoid") else np.trapz(tpr, fpr))
    return [round(float(x), 4) for x in fpr], [round(float(y), 4) for y in tpr], round(area, 4)


class MotorRandomForest:
    def __init__(self, n_estimators: int = 80, semilla: int = 42) -> None:
        self.X, self.y = cargar_datos_fallas()
        self.clases: List[str] = list(CLASES_ORDENADAS)
        n_clases = len(self.clases)

        rng = np.random.default_rng(semilla)
        train_idx: List[int] = []
        test_idx: List[int] = []
        for c in range(n_clases):
            idx_c = np.where(self.y == c)[0]
            perm = rng.permutation(idx_c)
            cut = int(len(perm) * 0.80)
            train_idx.extend(perm[:cut].tolist())
            test_idx.extend(perm[cut:].tolist())

        X_train, y_train = self.X[train_idx], self.y[train_idx]
        self.X_test, self.y_test = self.X[test_idx], self.y[test_idx]

        self.arboles: List[_ArbolDecisionNumpy] = []
        imp_total = np.zeros(len(COLUMNAS_X), dtype=np.float64)
        for _ in range(n_estimators):
            boot = rng.choice(len(X_train), size=len(X_train), replace=True)
            arb = _ArbolDecisionNumpy(n_clases=n_clases, max_depth=7, max_features=3)
            arb.fit(X_train[boot], y_train[boot], rng)
            self.arboles.append(arb)
            imp_total += arb.importances

        soma_imp = float(np.sum(imp_total))
        self.feature_importances_ = imp_total / soma_imp if soma_imp > 0 else np.ones(len(COLUMNAS_X)) / len(COLUMNAS_X)

        self.y_proba = self._predict_proba(self.X_test)
        self.y_pred = np.argmax(self.y_proba, axis=1)

    def _predict_proba(self, X: np.ndarray) -> np.ndarray:
        return np.mean([arb.predict_proba(X) for arb in self.arboles], axis=0)

    def obtener_metricas(self) -> Dict[str, Any]:
        n_clases = len(self.clases)
        acc = float(np.mean(self.y_pred == self.y_test))

        cm = np.zeros((n_clases, n_clases), dtype=int)
        for yt, yp in zip(self.y_test, self.y_pred):
            cm[int(yt), int(yp)] += 1

        total = int(cm.sum())
        vp = np.diag(cm)
        fp = cm.sum(axis=0) - vp
        fn = cm.sum(axis=1) - vp
        vn = total - (vp + fp + fn)

        etiquetas_cortas = [ETIQUETAS_CORTAS.get(c, c) for c in self.clases]

        metricas_clases = []
        for i, clase in enumerate(self.clases):
            metricas_clases.append({
                "clase": clase,
                "etiqueta_corta": etiquetas_cortas[i],
                "vp": int(vp[i]),
                "fp": int(fp[i]),
                "fn": int(fn[i]),
                "vn": int(vn[i]),
            })

        curvas_roc = []
        aucs = []
        for i, clase in enumerate(self.clases):
            y_bin_i = (self.y_test == i).astype(int)
            fpr, tpr, roc_auc = _calcular_roc_binaria(y_bin_i, self.y_proba[:, i])
            aucs.append(roc_auc)
            curvas_roc.append({
                "clase": clase,
                "etiqueta_corta": etiquetas_cortas[i],
                "auc": roc_auc,
                "fpr": fpr,
                "tpr": tpr,
            })

        y_bin_all = np.eye(n_clases, dtype=int)[self.y_test].ravel()
        fpr_micro, tpr_micro, auc_micro = _calcular_roc_binaria(y_bin_all, self.y_proba.ravel())
        auc_macro = float(np.mean(aucs))

        orden = np.argsort(self.feature_importances_)[::-1]
        importancia_variables = [
            {
                "variable": str(COLUMNAS_X[idx]),
                "importancia_porcentaje": round(float(self.feature_importances_[idx] * 100), 2),
            }
            for idx in orden
        ]

        return {
            "accuracy": round(acc, 4),
            "accuracy_porcentaje": round(acc * 100, 1),
            "umbral_aprobado": bool(acc >= 0.80),
            "auc_macro": round(auc_macro, 4),
            "auc_micro": round(auc_micro, 4),
            "total_registros": int(len(self.X)),
            "total_test": int(len(self.y_test)),
            "clases": self.clases,
            "etiquetas_cortas": etiquetas_cortas,
            "matriz_confusion": [[int(val) for val in fila] for fila in cm],
            "metricas_clases": metricas_clases,
            "curvas_roc": curvas_roc,
            "micro_promedio": {
                "auc": auc_micro,
                "fpr": fpr_micro,
                "tpr": tpr_micro,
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