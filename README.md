# MotoLibre · Plataforma Web Cloud, Ciberseguridad y Machine Learning

Plataforma integral para el taller mecánico de motocicletas y automóviles **MotoLibre**, desarrollada con:
- **Frontend:** Angular v18+ (Standalone Components + Tailwind CSS + Chart.js)
- **Backend Analítico (Serverless):** Python FastAPI + scikit-learn + pandas (`K-Means` y `Random Forest`)
- **Base de Datos & Seguridad:** Supabase PostgreSQL (RLS, Roles RBAC y Bitácora de Auditoría)
- **Despliegue:** Vercel Monorepo

---

## 1. Configuración en Supabase
1. Crea un proyecto en [Supabase](https://supabase.com).
2. Abre **SQL Editor -> New Query**, copia todo el contenido de `supabase_schema.sql` y ejecútalo (**Run**).
3. Ve a **Project Settings -> API** y copia tu `Project URL` y tu `anon public key`.
4. Pega ambas credenciales en:
   - `frontend/src/environments/environment.ts`
   - `frontend/src/environments/environment.prod.ts`

---

## 2. Ejecución en Local

### Terminal 1: Backend Python (FastAPI)
```bash
python -m venv .venv
# En Windows:
.venv\Scripts\activate
# En Linux/Mac:
source .venv/bin/activate

pip install -r api/requirements.txt uvicorn
uvicorn api.index:app --reload --port 8000
```
Verifica la documentación interactiva en: `http://localhost:8000/docs`

### Terminal 2: Frontend Angular
```bash
cd frontend
npm install
npm start
```
Abre la aplicación en: `http://localhost:4200`

---

## 3. Despliegue en Vercel
1. Sube esta carpeta completa (`motolibre-platform`) a un repositorio en GitHub.
2. Importa el repositorio en [Vercel](https://vercel.com).
3. Vercel detectará `vercel.json`, compilará Angular en `/` y publicará la API de Python en `/api/*` dentro del mismo dominio.
