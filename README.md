# Guía de Instalación y Ejecución - Dental Oral Health CDSS

Este es un Sistema de Soporte para la Toma de Decisiones Clínicas (CDSS) diseñado para la detección asistida por Inteligencia Artificial (YOLOv11) de patologías dentales a partir de radiografías dentales estándar y archivos en formato DICOM. Cuenta con un backend en **FastAPI**, un frontend en **React + Vite** y herramientas de explicabilidad de IA (XAI) mediante mapas de atención como EigenCAM y Grad-CAM++.

---

## 📋 Requisitos Previos

Antes de comenzar, asegúrate de tener instalado en tu computadora:

1. **Python 3.10 o superior** (Se recomienda añadir Python al PATH durante la instalación).
2. **Node.js** (v18.0.0 o superior) junto con **npm** (administrador de paquetes de Node).
3. **Git** (opcional, para el control de versiones).

---

## 🛠️ Paso 1: Instalación de Dependencias

### 1. Backend (FastAPI & IA)

El backend requiere configurar un entorno virtual de Python e instalar las librerías necesarias (como OpenCV, PyDicom, FastAPI, Uvicorn y Ultralytics).

1. Abre una terminal (PowerShell o CMD en Windows, o Terminal en macOS/Linux).
2. Navega al directorio del backend:
   ```bash
   cd backend
   ```
3. Crea un entorno virtual de Python (nombre recomendado: `venv_dental`):
   ```bash
   python -m venv venv_dental
   ```
4. Activa el entorno virtual según tu sistema operativo:
   * **Windows (PowerShell):**
     ```powershell
     .\venv_dental\Scripts\Activate.ps1
     ```
   * **Windows (CMD):**
     ```cmd
     .\venv_dental\Scripts\activate.bat
     ```
   * **macOS / Linux:**
     ```bash
     source venv_dental/bin/activate
     ```
5. Actualiza `pip` e instala las dependencias del archivo `requirements.txt`:
   ```bash
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   ```

### 2. Frontend (React & Vite)

1. Abre otra ventana de terminal y navega al directorio del frontend:
   ```bash
   cd frontend
   ```
2. Instala todos los paquetes de Node.js requeridos:
   ```bash
   npm install
   ```

---

## 🚀 Paso 2: Ejecución del Sistema

### Método Rápido (Solo Windows)

Si estás en Windows y ya completaste los pasos de instalación anteriores, puedes ejecutar todo el sistema de manera automática usando el lanzador:

1. Haz doble clic en el archivo [start.bat](file:///d:/sistema_ia_odontologo/start.bat) en la raíz del proyecto, o ejecútalo desde la consola:
   ```cmd
   .\start.bat
   ```
2. Esto abrirá una ventana de comando para el backend de FastAPI (puerto 8000) e iniciará el servidor de desarrollo de React en la consola actual.

---

### Método Manual (Cualquier Sistema Operativo)

Para correr los servidores de manera individual en terminales separadas:

#### A. Iniciar el Backend
1. Navega a la carpeta del backend y asegúrate de tener el entorno virtual activo:
   ```bash
   cd backend
   # Activa tu entorno virtual (ej. .\venv_dental\Scripts\activate en Windows)
   ```
2. Ejecuta el servidor FastAPI con Uvicorn:
   ```bash
   python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```
3. El backend estará disponible en `http://localhost:8000` y podrás visualizar la documentación interactiva de la API en `http://localhost:8000/docs`.

#### B. Iniciar el Frontend
1. Abre una nueva terminal y navega a la carpeta del frontend:
   ```bash
   cd frontend
   ```
2. Ejecuta el servidor de desarrollo de React (Vite):
   ```bash
   npm run dev
   ```
3. El frontend estará disponible en la URL que se muestre en consola (usualmente `http://localhost:5173`). Abre esta dirección en tu navegador.

---

## 🧠 Configuración del Modelo de IA (YOLOv11)

El sistema soporta dos modos de funcionamiento para las inferencias de diagnóstico:

1. **Modo de Producción/Inferencia Real**:
   * Descarga o entrena tus pesos del modelo YOLOv11 y nombra el archivo como `best.pt`.
   * Coloca el archivo `best.pt` dentro del directorio `backend/` (o configura la variable de entorno `DENTAL_MODEL_PATH` con la ruta completa a tus pesos).
   * Al iniciar el backend, se detectará automáticamente el archivo, se cargará el modelo y se generarán diagnósticos reales y mapas de atención XAI auténticos.

2. **Modo Simulado / Demostración (Fallback Mock Mode)**:
   * Si no tienes el archivo `best.pt` de inmediato, o si no se cuenta con recursos de GPU, **¡no te preocupes!**
   * El sistema detectará la ausencia del modelo e iniciará automáticamente en **modo de diagnóstico simulado**. Esto te permitirá interactuar con la interfaz completa, subir radiografías, generar reportes clínicos interactivos y visualizar simulaciones de mapas de calor sin necesidad de configurar librerías de Deep Learning pesadas.

---

## 📊 Módulo de Machine Learning (Opcional)

Si deseas reentrenar o preparar datos para el modelo en la carpeta [ml](file:///d:/sistema_ia_odontologo/ml):
* **`preprocess.py`**: Convierte y organiza radiografías dentales en el formato requerido por YOLO.
* **`train.py`**: Script de entrenamiento de YOLOv11 utilizando los conjuntos de entrenamiento definidos en `data.yaml`.

---

## Despliegue en Render

El repositorio incluye `Dockerfile` y `render.yaml` para desplegar la aplicación como un único **Web Service** en Render:

* El contenedor construye el frontend React/Vite.
* Copia el build generado a `frontend/dist`.
* Levanta FastAPI con Uvicorn.
* FastAPI sirve tanto la API (`/api/...`) como la pagina web compilada.
* Render usa `/healthz` como health check.

Pasos:

1. Conecta este repositorio de GitHub en Render.
2. Crea un nuevo servicio usando Blueprint o Web Service.
3. Render detectará `render.yaml` y construirá usando Docker.
4. Al terminar, abre la URL `.onrender.com` del servicio.

### Acceso demo

La aplicación incluye una pantalla de acceso local para demostración:

* Odontólogo: `dr.garcia@clinica.com` / `dental123`
* Administrador: `admin@clinica.com` / `admin123`

También se puede entrar directamente desde los botones de acceso rápido.

Nota: el despliegue en Render está preparado para iniciar en modo simulado/demo por defecto. Esto permite publicar y probar la página completa sin subir pesos pesados de IA.

Para activar diagnóstico real con YOLO en producción se necesita:

1. Agregar o montar el archivo de pesos del modelo (`best.pt`) y configurar `DENTAL_MODEL_PATH` si no está en `backend/best.pt`.
2. Instalar las dependencias ML de `backend/requirements-ml.txt` en lugar de solo `backend/requirements.txt`.
3. Usar una instancia de Render con memoria suficiente para cargar PyTorch/Ultralytics.
