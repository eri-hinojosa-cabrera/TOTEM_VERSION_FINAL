# 🗿 BACK_TOTEM – Sistema de Tótem Interactivo

Sistema completo de **tótem interactivo** que integra:

* 🎥 **Detección de manos** (Python + Flask + MediaPipe/TensorFlow)
* 🎙️ **Activación de micrófono por gesto**
* 🌐 **Frontend web** desarrollado con **React + Vite**
* 🔌 Comunicación entre servicios backend y frontend

Este repositorio contiene **backend + frontend**, organizados para ejecutarse localmente en desarrollo.

---

## 📂 Estructura del proyecto

```bash
BACK_TOTEM/
├── frontend_final_totem/     # Frontend React + Vite
├── venv_together/            # Entorno virtual principal
├── venv310/                  # Entorno virtual Python 3.10
├── api.py                    # API principal
├── hand_detector_service.py  # Servicio de detección de manos
├── main.py                   # Punto de entrada backend
├── pdf_processor.py          # Procesamiento de PDFs
├── pregunta_a_tu_pdf.py      # QA sobre PDF
├── transcriptor.py           # Transcripción de audio
├── requirements.txt          # Dependencias Python
├── README.md                 # Documentación del proyecto
└── Tiquipayalnfor.pdf        # Documento de prueba
```

---

## ⚙️ Requisitos previos

### 🔹 Backend

* Python **3.10**
* PowerShell (Windows)

### 🔹 Frontend

* Node.js **18+**
* npm

Verificar versiones:

```powershell
python --version
node -v
npm -v
```

---

## 🔐 Credenciales de prueba (Totem Admin)

⚠️ **Solo para entorno local / académico**

```
Correo: admin@totem.com
Contraseña: admin123
```
## 🧠 Activación de entornos virtuales

El proyecto utiliza **múltiples entornos virtuales**.

### 1️⃣ Activar entorno principal

```powershell
& C:/Users/Erick/Documentos/Back_totem/venv_together/Scripts/Activate.ps1
```

### 2️⃣ Activar Python 3.10

```powershell
venv310\Scripts\activate
```

Verifica:

```powershell
python --version
```

---

## ✋ Ejecutar servicio de detección de manos

Este servicio detecta la mano del usuario para **activar el micrófono**.

```powershell
python hand_detector_service.py
```

Salida esperada:

```text
🚀 SERVICIO DE DETECCIÓN DE MANOS INICIADO
💡 Muestra tu mano para activar el micrófono
* Running on http://127.0.0.1:8001
```

📌 **IMPORTANTE**: mantener este proceso activo mientras se usa el frontend.

---

## 🌐 Ejecutar Frontend (React + Vite)

Abrir **otra terminal** y ejecutar:

```powershell
cd .\frontend_final_totem\
npm install
npm run dev
```

Salida esperada:

```text
VITE ready
Local: http://localhost:5173/
```

Abrir en el navegador:
👉 [http://localhost:5173](http://localhost:5173)

---

## 🔁 Flujo de ejecución recomendado

1️⃣ Activar entorno virtual
2️⃣ Ejecutar `hand_detector_service.py`
3️⃣ Ejecutar frontend con `npm run dev`
4️⃣ Acceder al sistema desde el navegador

---

## ⚠️ Advertencias

* ❌ **No subir carpetas `venv` a GitHub**
* ❌ No usar el servidor Flask en producción
* ✔️ Uso exclusivo para desarrollo / pruebas

---

## 🧹 .gitignore recomendado

```gitignore
venv/
venv310/
venv_together/
venv_streamlit/
__pycache__/
.env
node_modules/
dist/
```

---

## 👤 Autor

* **Nombre:** Erika Hinojosa
* **Proyecto:** Sistema Tótem Interactivo
* **Tecnologías:** Python, Flask, React, Vite, TensorFlow, MediaPipe

---

✨ Proyecto académico desarrollado para integración de visión por computadora y frontend web
