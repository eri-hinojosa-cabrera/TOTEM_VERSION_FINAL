# 🎤 PDF Chat con Reconocimiento de Voz

Sistema completo de chat con PDFs usando reconocimiento de voz, FastAPI, FAISS, Google Gemini y React.

## 🎯 Características

- ✅ **Reconocimiento de voz** en el frontend (Web Speech API)
- ✅ **Backend FastAPI** con endpoints específicos
- ✅ **FAISS** para búsqueda vectorial eficiente
- ✅ **Google Gemini** (gemini-1.5-pro) como LLM
- ✅ **Embeddings multilingües** (español/inglés)
- ✅ **Subir y gestionar múltiples PDFs**
- ✅ **Interface React moderna** con sidebar
- ✅ **Historial de conversación**

## 📁 Estructura del Proyecto

```
proyecto/
├── backend/
│   ├── main.py              # API FastAPI
│   ├── requirements.txt     # Dependencias Python
│   ├── .env                 # Variables de entorno
│   ├── pdfs/                # PDFs subidos (auto-creado)
│   └── indices/             # Índices FAISS (auto-creado)
└── frontend/
    ├── src/
    │   ├── App.jsx          # Componente principal React
    │   └── App.css          # Estilos
    ├── package.json
    └── public/
```

---

## 🚀 Instalación y Configuración

### 1️⃣ Backend (FastAPI)

#### Paso 1: Crear entorno virtual

```bash
cd backend
python -m venv venv

# Linux/Mac
source venv/bin/activate

# Windows
venv\Scripts\activate
```

#### Paso 2: Instalar dependencias

```bash
pip install -r requirements.txt
```

#### Paso 3: Configurar API Key de Google

Crea un archivo `.env` en la carpeta `backend`:

```env
GOOGLE_API_KEY=tu_api_key_de_google_aqui
```

**Obtener API Key de Google:**
1. Ve a https://makersuite.google.com/app/apikey
2. Crea un proyecto o selecciona uno existente
3. Haz clic en "Create API Key"
4. Copia la clave y pégala en el archivo `.env`

#### Paso 4: Ejecutar el backend

```bash
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

El backend estará disponible en: **http://localhost:8000**

Documentación API (Swagger): **http://localhost:8000/docs**

---

### 2️⃣ Frontend (React)

#### Paso 1: Instalar dependencias

```bash
cd frontend
npm install
```

#### Paso 2: Ejecutar el frontend

```bash
npm start
```

El frontend estará disponible en: **http://localhost:3000**

---

## 📡 Endpoints del Backend

### 1. Health Check
```http
GET /
```
Verifica que la API esté corriendo y muestra el PDF actual.

### 2. Listar PDFs
```http
GET /pdfs
```
Retorna la lista de todos los PDFs disponibles.

**Respuesta:**
```json
{
  "pdfs": ["documento1.pdf", "documento2.pdf"]
}
```

### 3. Subir PDF
```http
POST /upload
Content-Type: multipart/form-data

file: archivo.pdf
```

**Respuesta:**
```json
{
  "message": "PDF subido y procesado exitosamente",
  "filename": "archivo.pdf",
  "pdf_path": "pdfs/archivo.pdf"
}
```

### 4. Establecer PDF Actual
```http
POST /set-pdf?pdf_name=documento.pdf
```

**Respuesta:**
```json
{
  "message": "PDF 'documento.pdf' establecido como actual",
  "pdf_name": "documento.pdf"
}
```

### 5. Chat (Pregunta al PDF) 🎯
```http
POST /chat
Content-Type: application/json

{
  "question": "¿De qué trata el documento?",
  "pdf_name": "documento.pdf"  // Opcional
}
```

**Respuesta:**
```json
{
  "answer": "El documento trata sobre...",
  "context": [
    {
      "content": "Texto del contexto...",
      "metadata": {"page": 1, "source": "documento.pdf"}
    }
  ]
}
```

### 6. Obtener PDF Actual
```http
GET /current-pdf
```

**Respuesta:**
```json
{
  "current_pdf": "documento.pdf",
  "has_pdf": true
}
```

---

## 🎤 Uso del Frontend con Voz

### Funcionalidades:

1. **Subir PDF:**
   - Usa el botón "Subir PDF" en el sidebar
   - Selecciona un archivo PDF de tu computadora
   - El sistema lo procesará automáticamente

2. **Seleccionar PDF:**
   - En el sidebar verás todos los PDFs disponibles
   - Haz clic en uno para establecerlo como actual
   - El PDF seleccionado aparecerá en el header

3. **Hacer Preguntas por Voz:**
   - Haz clic en "🎧 Escuchar"
   - Habla tu pregunta en español
   - El sistema la enviará automáticamente
   - La respuesta aparecerá en el chat

4. **Hacer Preguntas por Texto:**
   - Escribe tu pregunta en el input
   - Presiona Enter
   - La respuesta aparecerá en el chat

5. **Detener Escucha:**
   - Haz clic en "⏹ Detener" para pausar el reconocimiento de voz

---

## 🔧 Configuración Avanzada

### Cambiar el Modelo de Embeddings

En `main.py`, línea 35:

```python
embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
)
```

Otros modelos recomendados:
- `sentence-transformers/all-MiniLM-L6-v2` (inglés, más rápido)
- `sentence-transformers/paraphrase-multilingual-mpnet-base-v2` (mejor calidad)

### Cambiar el Modelo de Google Gemini

En `main.py`, línea 27:

```python
llm = ChatGoogleGenerativeAI(
    model="gemini-1.5-pro",  # Cambiar aquí
    temperature=0,
    # ...
)
```

Modelos disponibles:
- `gemini-1.5-pro` (mejor calidad, más lento)
- `gemini-1.5-flash` (más rápido, buena calidad)
- `gemini-pro` (modelo anterior)

### Ajustar Parámetros de Texto Splitting

En `main.py`, función `generar_bd_vectorial`:

```python
text_splitter = CharacterTextSplitter(
    chunk_size=1000,      # Tamaño de cada chunk
    chunk_overlap=30,     # Superposición entre chunks
    separator="\n"        # Separador de texto
)
```

### Cambiar Idioma de Reconocimiento de Voz

En `App.jsx`, línea 26:

```javascript
recognition.lang = "es-AR";  // Cambiar aquí
```

Códigos de idioma:
- `es-AR` - Español (Argentina)
- `es-ES` - Español (España)
- `es-MX` - Español (México)
- `en-US` - Inglés (Estados Unidos)

---

## 🐛 Solución de Problemas

### Backend no inicia

**Error: "GOOGLE_API_KEY not found"**
- Verifica que el archivo `.env` existe en la carpeta `backend`
- Verifica que la API key es válida
- Reinicia el servidor después de agregar la clave

**Error: "No module named 'langchain'"**
```bash
pip install -r requirements.txt
```

**Error: "Port 8000 already in use"**
- Cambia el puerto en el comando de inicio:
```bash
uvicorn main:app --reload --port 8001
```
- Y actualiza `API_URL` en `App.jsx`

### Frontend no conecta con el backend

**Error: "Failed to fetch"**
- Verifica que el backend esté corriendo en `http://localhost:8000`
- Verifica la consola del navegador para errores CORS
- Asegúrate de que `API_URL` en `App.jsx` apunte correctamente

### Reconocimiento de voz no funciona

**"Tu navegador no soporta Speech Recognition"**
- Usa Google Chrome o Microsoft Edge
- Safari y Firefox tienen soporte limitado
- Verifica que tengas micrófono conectado

**El micrófono no capta audio**
- Permite permisos de micrófono en el navegador
- Verifica configuración de audio del sistema
- Habla cerca del micrófono

### PDF no se procesa

**"Error al procesar PDF"**
- Verifica que el PDF no esté corrupto
- Asegúrate de que el PDF tenga texto (no solo imágenes)
- Verifica que hay espacio en disco

---

## 📊 Mejoras Futuras

- [ ] Soporte para múltiples idiomas en la interface
- [ ] Conversión de texto a voz para las respuestas
- [ ] Historial persistente de conversaciones
- [ ] Soporte para documentos Word y Excel
- [ ] Autenticación de usuarios
- [ ] Base de datos PostgreSQL para producción
- [ ] Deploy en la nube (AWS, GCP, Azure)
- [ ] Búsqueda semántica avanzada
- [ ] Exportar conversaciones a PDF

---

## 🧪 Testing

### Probar el Backend

```bash
# Test básico con curl
curl http://localhost:8000/

# Subir PDF
curl -X POST http://localhost:8000/upload \
  -F "file=@/ruta/al/documento.pdf"

# Hacer pregunta
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "¿De qué trata?"}'
```

### Probar el Frontend

1. Abre el navegador en http://localhost:3000
2. Abre las DevTools (F12)
3. Ve a la pestaña Console
4. Verifica que no haya errores
5. Ve a la pestaña Network para ver las requests

---

## 🔐 Seguridad

### Para Producción:

1. **Variables de Entorno:**
   - Nunca subas `.env` a Git
   - Usa servicios como AWS Secrets Manager

2. **CORS:**
   - Restringe `allow_origins` a dominios específicos:
   ```python
   allow_origins=["https://tudominio.com"]
   ```

3. **Rate Limiting:**
   - Implementa límites de requests por IP
   - Usa librerías como `slowapi`

4. **Validación:**
   - Valida tamaño máximo de PDFs
   - Sanitiza nombres de archivos
   - Verifica tipos de archivos

5. **HTTPS:**
   - Usa certificados SSL en producción
   - Nunca uses HTTP para APIs públicas

---

## 📝 Licencia

MIT License - Libre para uso personal y comercial

---

## 🤝 Contribuciones

Las contribuciones son bienvenidas! Por favor:

1. Fork el repositorio
2. Crea una rama para tu feature
3. Haz commit de tus cambios
4. Push a la rama
5. Abre un Pull Request

---

## 📧 Soporte

Si tienes problemas:
1. Revisa esta documentación
2. Verifica los logs del backend
3. Revisa la consola del navegador
4. Abre un issue en GitHub

---

## 🎉 Créditos

- **LangChain** - Framework LLM
- **Google Gemini** - Modelo de lenguaje
- **FAISS** - Búsqueda vectorial
- **FastAPI** - Framework web Python
- **React** - Framework frontend
- **Web Speech API** - Reconocimiento de voz