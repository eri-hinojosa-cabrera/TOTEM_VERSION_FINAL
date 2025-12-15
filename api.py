from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pdf_processor import answer_question

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Question(BaseModel):
    question: str

@app.post("/chat")
def chat_with_pdf(data: Question):
    print(f"📩 Nueva pregunta recibida: {data.question}")
    answer = answer_question(data.question)
    print(f"📤 Enviando respuesta: {answer[:80]}...")  # solo los primeros 80 caracteres
    return {"question": data.question, "answer": answer}
