import os

os.environ["LOKY_MAX_CPU_COUNT"] = "1"
os.environ["OMP_NUM_THREADS"] = "1"

from typing import Any, Dict, List, Optional
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, auc, confusion_matrix, roc_curve
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import label_binarize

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


def generar_dataset_simulado(ruta_csv: str, n: int = 600, semilla: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(semilla)
    fallas = [
        "Desgaste de Frenos",
        "Sistema Electrico / Bateria",
        "Carburacion / Inyeccion",
        "Transmision / Kit de Arrastre",
        "Mantenimiento Preventivo",
    ]
    probs = [0.24, 0.20, 0.22, 0.18, 0.16]
    filas = []

    for _ in range(n):
        falla = rng.choice(fallas, p=probs)

        if falla == "Desgaste de Frenos":
            km = int(rng.integers(14000, 65000))
            antig = int(rng.integers(2, 12))
            dias = int(rng.integers(90, 300))
            ruido = int(rng.choice([0, 1], p=[0.05, 0.95]))
            vib = int(rng.choice([0, 1], p=[0.80, 0.20]))
            humo = int(rng.choice([0, 1], p=[0.95, 0.05]))
            enc = int(rng.choice([0, 1], p=[0.92, 0.08]))
            pot = int(rng.choice([0, 1], p=[0.88, 0.12]))
        elif falla == "Sistema Electrico / Bateria":
            km = int(rng.integers(8000, 72000))
            antig = int(rng.integers(2, 14))
            dias = int(rng.integers(70, 320))
            ruido = int(rng.choice([0, 1], p=[0.92, 0.08]))
            vib = int(rng.choice([0, 1], p=[0.88, 0.12]))
            humo = int(rng.choice([0, 1], p=[0.95, 0.05]))
            enc = int(rng.choice([0, 1], p=[0.05, 0.95]))
            pot = int(rng.choice([0, 1], p=[0.78, 0.22]))
        elif falla == "Carburacion / Inyeccion":
            km = int(rng.integers(20000, 85000))
            antig = int(rng.integers(3, 16))
            dias = int(rng.integers(120, 360))
            ruido = int(rng.choice([0, 1], p=[0.90, 0.10]))
            vib = int(rng.choice([0, 1], p=[0.70, 0.30]))
            humo = int(rng.choice([0, 1], p=[0.10, 0.90]))
            enc = int(rng.choice([0, 1], p=[0.65, 0.35]))
            pot = int(rng.choice([0, 1], p=[0.08, 0.92]))
        elif falla == "Transmision / Kit de Arrastre":
            km = int(rng.integers(22000, 85000))
            antig = int(rng.integers(3, 15))
            dias = int(rng.integers(110, 340))
            ruido = int(rng.choice([0, 1], p=[0.82, 0.18]))
            vib = int(rng.choice([0, 1], p=[0.05, 0.95]))
            humo = int(rng.choice([0, 1], p=[0.94, 0.06]))
            enc = int(rng.choice([0, 1], p=[0.92, 0.08]))
            pot = int(rng.choice([0, 1], p=[0.50, 0.50]))
        else:
            km = int(rng.integers(1000, 22000))
            antig = int(rng.integers(0, 5))
            dias = int(rng.integers(30, 150))
            ruido = int(rng.choice([0, 1], p=[0.95, 0.05]))
            vib = int(rng.choice([0, 1], p=[0.95, 0.05]))
            humo = int(rng.choice([0, 1], p=[0.97, 0.03]))
            enc = int(rng.choice([0, 1], p=[0.95, 0.05]))
            pot = int(rng.choice([0, 1], p=[0.94, 0.06]))

        filas.append([km, antig, dias, ruido, vib, humo, enc, pot, falla])

    df = pd.DataFrame(filas, columns=COLUMNAS_X + [COLUMNA_Y])
    try:
        df.to_csv(ruta_csv, sep=";", index=False)
    except OSError:
        pass
    return df


def cargar_datos_fallas() -> pd.DataFrame:
    base_dir = os.path.dirname(os.path.abspath(__file__))
    ruta_repo = os.path.join(base_dir, "data", "DatosFallasMotoLibre.csv")
    ruta_tmp = "/tmp/DatosFallasMotoLibre.csv"

    if os.path.exists(ruta_repo):
        return pd.read_csv(ruta_repo, sep=";")
    if os.path.exists(ruta_tmp):
        return pd.read_csv(ruta_tmp, sep=";")
    return generar_dataset_simulado(ruta_tmp)


class MotorRandomForest:
    def __init__(self) -> None:
        self.df = cargar_datos_fallas()
        X = self.df[COLUMNAS_X]
        y = self.df[COLUMNA_Y]

        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.20, random_state=42, stratify=y
        )

        self.modelo = RandomForestClassifier(
            n_estimators=150,
            max_depth=8,
            random_state=42,
        )
        self.modelo.fit(X_train, y_train)

        self.y_test = y_test
        self.y_pred = self.modelo.predict(X_test)
        self.y_proba = self.modelo.predict_proba(X_test)
        self.clases: List[str] = [str(c) for c in self.modelo.classes_]

    def obtener_metricas(self) -> Dict[str, Any]:
        acc = float(accuracy_score(self.y_test, self.y_pred))
        cm = confusion_matrix(self.y_test, self.y_pred, labels=self.clases)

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

        y_bin = label_binarize(self.y_test, classes=self.clases)
        curvas_roc = []
        aucs = []
        for i, clase in enumerate(self.clases):
            fpr, tpr, _ = roc_curve(y_bin[:, i], self.y_proba[:, i])
            roc_auc = float(auc(fpr, tpr))
            aucs.append(roc_auc)
            curvas_roc.append({
                "clase": clase,
                "etiqueta_corta": etiquetas_cortas[i],
                "auc": round(roc_auc, 4),
                "fpr": [round(float(x), 4) for x in fpr],
                "tpr": [round(float(y), 4) for y in tpr],
            })

        fpr_micro, tpr_micro, _ = roc_curve(y_bin.ravel(), self.y_proba.ravel())
        auc_micro = float(auc(fpr_micro, tpr_micro))
        auc_macro = float(np.mean(aucs))

        importancias = self.modelo.feature_importances_
        orden = np.argsort(importancias)[::-1]
        importancia_variables = [
            {
                "variable": str(COLUMNAS_X[idx]),
                "importancia_porcentaje": round(float(importancias[idx] * 100), 2),
            }
            for idx in orden
        ]

        return {
            "accuracy": round(acc, 4),
            "accuracy_porcentaje": round(acc * 100, 1),
            "umbral_aprobado": bool(acc >= 0.80),
            "auc_macro": round(auc_macro, 4),
            "auc_micro": round(auc_micro, 4),
            "total_registros": int(len(self.df)),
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
        entrada = pd.DataFrame(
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
            columns=COLUMNAS_X,
        )

        probs = self.modelo.predict_proba(entrada)[0]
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
