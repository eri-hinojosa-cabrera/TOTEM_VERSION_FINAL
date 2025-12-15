import os
import tempfile
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from PyPDF2 import PdfReader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS
import google.generativeai as genai

app = FastAPI(title="PDF Q&A API con Gemini")

# Configurar CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Variables globales para almacenar el PDF procesado
knowledge_base = None
pdf_text = ""

# Modelo de entrada para preguntas
class QuestionRequest(BaseModel):
    question: str

# Configurar Gemini
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "AIzaSyDQsgTVyHAGWBLEUxBfvnMkbxjnAQoCS3Q")
genai.configure(api_key=GEMINI_API_KEY)


# -------------------------------------------------------------
# FUNCIONES
# -------------------------------------------------------------
def clean_markdown(text: str) -> str:
    """Eliminar *, **, -, •, # y cualquier otro marcado simple."""
    if not text:
        return ""

    for char in ["*", "#", "-", "•", "_"]:
        text = text.replace(char, "")

    return text.strip()


def create_embeddings(file_path: str) -> FAISS:
    """Crear embeddings del PDF."""
    global pdf_text

    try:
        with open(file_path, 'rb') as f:
            pdf_reader = PdfReader(f)
            text = ""

            for page in pdf_reader.pages:
                text += page.extract_text() or ""

        if not text.strip():
            raise ValueError("El PDF no contiene texto o no se pudo extraer.")

        pdf_text = text

        # Crear chunks
        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=800,
            chunk_overlap=100,
            length_function=len
        )
        chunks = text_splitter.split_text(text)

        if not chunks:
            raise ValueError("Error generando chunks de texto.")

        embeddings = HuggingFaceEmbeddings(
            model_name="sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
        )
        kb = FAISS.from_texts(chunks, embeddings)
        return kb

    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error procesando PDF: {e}")


# -------------------------------------------------------------
# ENDPOINT: SUBIR PDF
# -------------------------------------------------------------
@app.post("/upload-pdf")
async def upload_pdf(file: UploadFile = File(...)):
    global knowledge_base
    tmp_path = None

    try:
        if not file.filename.lower().endswith('.pdf'):
            raise HTTPException(status_code=400, detail="Solo se aceptan archivos PDF.")

        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
            tmp.write(await file.read())
            tmp_path = tmp.name

        print(f"PDF cargado en: {tmp_path}")

        # Procesar PDF
        knowledge_base = create_embeddings(tmp_path)

        return JSONResponse(content={
            "message": "PDF cargado y procesado correctamente.",
            "status": "ok"
        })

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except:
                pass


# -------------------------------------------------------------
# ENDPOINT: CHAT / CONSULTA
# -------------------------------------------------------------
@app.post("/chat")
async def chat(request: QuestionRequest):
    global knowledge_base, pdf_text

    try:
        if not knowledge_base:
            return JSONResponse(
                status_code=400,
                content={"error": "Debes subir un PDF primero (/upload-pdf)."}
            )

        question = request.question
        print(f"Pregunta recibida: {question}")

        # Buscar fragmentos relevantes
        docs = knowledge_base.similarity_search(question, k=3)
        context = "\n\n".join([doc.page_content for doc in docs])

        # Modelo Gemini
        model = genai.GenerativeModel('gemini-2.5-flash')

        prompt = f"""
Responde la siguiente pregunta usando solo la información del PDF.
Usa máximo 3 líneas. Responde claro, simple y directo.

Contexto:
{context}

Pregunta:
{question}

Respuesta:
"""

        response = model.generate_content(prompt)
        answer = clean_markdown(response.text)

        return JSONResponse(content={
            "answer": answer,
            "sources_count": len(docs)
        })

    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"error": f"Error procesando pregunta: {str(e)}"}
        )


# -------------------------------------------------------------
# ENDPOINT: SUBIR + PREGUNTAR (una sola llamada)
# -------------------------------------------------------------
@app.post("/ask")
async def ask_pdf(file: UploadFile = File(...), question: str = Form(...)):
    tmp_path = None

    try:
        if not file.filename.lower().endswith('.pdf'):
            raise HTTPException(status_code=400, detail="Solo se aceptan archivos PDF.")

        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
            tmp.write(await file.read())
            tmp_path = tmp.name

        # Crear embeddings
        kb = create_embeddings(tmp_path)

        docs = kb.similarity_search(question, k=3)
        context = "\n\n".join([doc.page_content for doc in docs])

        model = genai.GenerativeModel('gemini-2.5-flash')
        prompt = f"""
Responde la pregunta usando únicamente el contenido del PDF.
Máximo 3 líneas. Claro y directo.

Contexto:
{context}

Pregunta:
{question}

Respuesta:
"""
        response = model.generate_content(prompt)
        answer = clean_markdown(response.text)

        return JSONResponse(content={
            "answer": answer,
            "sources_count": len(docs)
        })

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {e}")

    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except:
                pass


# -------------------------------------------------------------
# ENDPOINTS UTILITARIOS
# -------------------------------------------------------------
@app.get("/")
async def root():
    return {"message": "PDF Q&A API con Gemini funcionando", "status": "ok"}


@app.get("/health")
async def health():
    return {"status": "healthy", "pdf_loaded": knowledge_base is not None}


@app.get("/test")
async def test():
    return {"test": "endpoint funcionando", "gemini": "OK"}
