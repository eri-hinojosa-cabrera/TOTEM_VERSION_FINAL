import speech_recognition as sr
import datetime
import os

# Crear archivo .txt con nombre basado en fecha y hora
nombre_archivo = datetime.datetime.now().strftime("transcripcion_%Y-%m-%d_%H-%M-%S.txt")

# Iniciar reconocedor y micrófono
recognizer = sr.Recognizer()
mic = sr.Microphone()

# Mostrar info inicial
print("🎙️ Transcribiendo... (Ctrl+C para salir)")
print(f"📝 Guardando en: {nombre_archivo}")
print("🔊 Ajustando nivel de ruido ambiente...")

# Ajuste de ruido ambiente para mejor reconocimiento
with mic as source:
    recognizer.adjust_for_ambient_noise(source, duration=1)
    print(f"✅ Nivel de energía ajustado: {recognizer.energy_threshold}\n")

try:
    while True:
        with mic as source:
            print("🎧 Escuchando...")
            audio = recognizer.listen(source, phrase_time_limit=10)  # Limitar a 10s por frase para no cortar demasiado
        try:
            # Reconocimiento de voz con Google
            texto = recognizer.recognize_google(audio, language="es-AR")
            print("🗣️", texto)

            # Guardar en el archivo
            with open(nombre_archivo, "a", encoding="utf-8") as f:
                f.write(texto + "\n")

        except sr.UnknownValueError:
            print("[No se entendió]")
        except sr.RequestError as e:
            print(f"[Error de servicio]: {e}")

except KeyboardInterrupt:
    print("\n🛑 Transcripción finalizada.")
    print(f"📄 Archivo guardado: {os.path.abspath(nombre_archivo)}")
