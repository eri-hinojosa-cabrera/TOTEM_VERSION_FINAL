from transformers import pipeline
import PyPDF2
from typing import List
import re

def extract_text_from_pdf(pdf_path: str) -> str:
    """Extrae el texto completo de un PDF."""
    text = ""
    with open(pdf_path, "rb") as f:
        reader = PyPDF2.PdfReader(f)
        for page in reader.pages:
            content = page.extract_text()
            if content:
                text += content + " "
    return text.strip()

# Cargar el PDF una sola vez
print("📘 Cargando texto del PDF...")
pdf_text = extract_text_from_pdf("TiquipayaInfor.pdf")
print(f"✅ PDF cargado correctamente (longitud del texto: {len(pdf_text)} caracteres)")

print("🤖 Cargando modelo FLAN-T5...")
qa_model = pipeline(
    "text2text-generation",
    model="google/flan-t5-base",  # 🔹 Cambiado a 'base' para mejores respuestas
    max_length=512,
    device=-1  # CPU
)
print("✅ Modelo cargado correctamente.")

def crear_chunks(texto: str, max_length: int = 400) -> List[str]:
    """Divide el texto en fragmentos más pequeños por secciones."""
    # Dividir por secciones numeradas o por párrafos
    secciones = re.split(r'\n(?=\d+\.|\-)', texto)
    chunks = []
    
    for seccion in secciones:
        seccion = seccion.strip()
        if len(seccion) > max_length:
            # Si la sección es muy larga, dividirla en partes
            palabras = seccion.split()
            actual = []
            longitud = 0
            
            for palabra in palabras:
                longitud += len(palabra) + 1
                if longitud > max_length:
                    chunks.append(' '.join(actual))
                    actual = [palabra]
                    longitud = len(palabra)
                else:
                    actual.append(palabra)
            
            if actual:
                chunks.append(' '.join(actual))
        elif seccion:
            chunks.append(seccion)
    
    return chunks

def buscar_contexto_relevante(pregunta: str, chunks: List[str], top_k: int = 3) -> str:
    """Selecciona los fragmentos más relevantes del PDF según la pregunta."""
    pregunta_lower = pregunta.lower()
    
    # Palabras clave importantes (eliminar palabras comunes)
    palabras_ignorar = {'el', 'la', 'los', 'las', 'un', 'una', 'de', 'del', 'es', 'como', 'qué', 'cuál', 'dónde'}
    palabras_clave = [p for p in pregunta_lower.split() if p not in palabras_ignorar and len(p) > 2]
    
    scores = []
    for chunk in chunks:
        chunk_lower = chunk.lower()
        # Scoring mejorado: dar más peso a coincidencias exactas
        score = 0
        for palabra in palabras_clave:
            if palabra in chunk_lower:
                score += chunk_lower.count(palabra) * 2
        scores.append(score)
    
    # Obtener los top_k chunks más relevantes
    indices_relevantes = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)[:top_k]
    contexto = ' '.join([chunks[i] for i in indices_relevantes])
    
    return contexto

# Crear fragmentos del PDF
pdf_chunks = crear_chunks(pdf_text)
print(f"🧩 PDF dividido en {len(pdf_chunks)} fragmentos.")

def answer_question(question: str) -> str:
    """Genera una respuesta profesional basada en el contenido del PDF."""
    try:
        print(f"🧠 Recibí la pregunta: {question}")
        contexto = buscar_contexto_relevante(question, pdf_chunks)
        
        # Limitar el contexto a 800 caracteres para mejores respuestas
        contexto_recortado = contexto[:800]
        
        # 🔹 Prompt mejorado para respuestas concisas
        prompt = (
            f"Context: {contexto_recortado}\n\n"
            f"Question: {question}\n\n"
            f"Based on the context above, provide a clear and concise answer in Spanish. "
            f"Answer only what is asked, in 2-3 sentences maximum.\n\n"
            f"Answer:"
        )
        
        respuesta = qa_model(
            prompt,
            max_length=150,      # 🔹 Reducido para respuestas más cortas
            min_length=20,
            do_sample=True,
            temperature=0.5,     # 🔹 Reducido para respuestas más precisas
            top_p=0.85,
            num_return_sequences=1
        )[0]['generated_text']
        
        # Limpiar la respuesta
        respuesta = respuesta.strip()
        
        # Si la respuesta es muy corta o repite el contexto
        if len(respuesta) < 15 or contexto_recortado[:50] in respuesta:
            return "No encontré información específica sobre esa pregunta en el manual. ¿Podrías reformular tu consulta?"
        
        # Limitar la respuesta a 3 oraciones como máximo
        oraciones = re.split(r'[.!?]+', respuesta)
        oraciones = [o.strip() for o in oraciones if o.strip()]
        respuesta_final = '. '.join(oraciones[:3])
        
        if not respuesta_final.endswith('.'):
            respuesta_final += '.'
        
        print("✅ Respuesta generada correctamente.")
        return respuesta_final
        
    except Exception as e:
        print("❌ Error al procesar la pregunta:", e)
        return "Ocurrió un error al procesar tu consulta. Por favor, intenta nuevamente."