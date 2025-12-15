import cv2
import mediapipe as mp
import threading
import time
from flask import Flask, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# --- CONSTANTES ---
MIN_CONFIANZA_MANO = 0.3
FRAMES_CONSECUTIVOS = 5  # confirmar detección real

# --- VARIABLES GLOBALES ---
mano_detectada = False
lock = threading.Lock()
frame_mano_count = 0

# --- DETECTOR DE MANOS ---
mp_manos = mp.solutions.hands
manos = mp_manos.Hands(
    static_image_mode=False,
    max_num_hands=1,
    min_detection_confidence=MIN_CONFIANZA_MANO,
    min_tracking_confidence=MIN_CONFIANZA_MANO
)

def thread_camara():
    global mano_detectada, frame_mano_count

    cap = cv2.VideoCapture(0)
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
    print("📹 Cámara inicializada para detección de manos")

    while True:
        ret, frame = cap.read()
        if not ret or frame is None:
            time.sleep(0.1)
            continue

        # Convertir a RGB para MediaPipe
        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        resultado = manos.process(frame_rgb)
        hay_mano = resultado.multi_hand_landmarks is not None

        with lock:
            if hay_mano:
                frame_mano_count += 1
                # Confirmar mano tras varios frames consecutivos
                if frame_mano_count >= FRAMES_CONSECUTIVOS and not mano_detectada:
                    mano_detectada = True
                    print("✋ ¡Mano detectada!")
            else:
                frame_mano_count = 0
                # Si la mano desaparece, resetear inmediatamente
                if mano_detectada:
                    mano_detectada = False
                    print("👋 Mano retirada - listo para nueva detección")

        time.sleep(0.05)

    cap.release()

# --- RUTAS ---
@app.route('/hand-status', methods=['GET'])
def hand_status():
    with lock:
        return jsonify({
            'hand_detected': mano_detectada
        })

@app.route('/reset-hand', methods=['POST'])
def reset_hand():
    global mano_detectada, frame_mano_count
    with lock:
        mano_detectada = False
        frame_mano_count = 0
        print("🔄 Estado reseteado - esperando nueva mano")
    return jsonify({'status': 'reset'})

# --- INICIO ---
if __name__ == '__main__':
    camara_thread = threading.Thread(target=thread_camara, daemon=True)
    camara_thread.start()
    print("🚀 SERVICIO DE DETECCIÓN DE MANOS INICIADO")
    print("💡 Muestra tu mano para activar el micrófono")
    app.run(host='127.0.0.1', port=8001, debug=False, threaded=True)