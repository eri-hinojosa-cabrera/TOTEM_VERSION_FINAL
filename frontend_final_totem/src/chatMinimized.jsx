import React, { useState, useEffect, useRef } from "react";
import { MessageCircle, X, Minimize2 } from "lucide-react";

const ChatMinimized = ({ currentPdfUrl, totemName }) => {
  const [messages, setMessages] = useState([]);
  const [listening, setListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState("");
  const [waitingTime, setWaitingTime] = useState(0);
  const [isOpen, setIsOpen] = useState(true);
  const [isMinimized, setIsMinimized] = useState(false);
  
  const recognitionRef = useRef(null);
  const chatBoxRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const finalTranscriptRef = useRef("");
  const isListeningRef = useRef(false);
  const handCheckIntervalRef = useRef(null);
  const isSpeakingRef = useRef(false);

  const speakText = (text) => {
    if (!text) return;

    window.speechSynthesis.cancel();
    isSpeakingRef.current = true;

    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const spanishVoice = voices.find(v => v.lang.startsWith("es")) || voices[0];
    utterance.voice = spanishVoice;
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      console.log("🔊 Reproduciendo respuesta...");
      if (recognitionRef.current && listening) {
        try {
          recognitionRef.current.stop();
          setListening(false);
          isListeningRef.current = false;
        } catch {}
      }
    };

    utterance.onend = () => {
      console.log("🔚 Voz terminada");
      isSpeakingRef.current = false;
    };

    utterance.onerror = () => {
      isSpeakingRef.current = false;
    };

    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    window.speechSynthesis.onvoiceschanged = () => {
      const voices = window.speechSynthesis.getVoices();
      console.log("🎤 Voces disponibles:", voices);
    };
  }, []);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.error("Speech Recognition no soportado");
      setMessages([{ sender: "bot", text: "❌ Tu navegador no soporta reconocimiento de voz" }]);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "es-AR";
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = true;

    recognition.onstart = () => {
      console.log("✅ Reconocimiento INICIADO");
      finalTranscriptRef.current = "";
      setCurrentTranscript("");
    };

    recognition.onresult = (event) => {
      let interimTranscript = "";
      let finalTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + " ";
        } else {
          interimTranscript += transcript;
        }
      }

      if (finalTranscript) {
        finalTranscriptRef.current += finalTranscript;
        console.log("📝 Texto final acumulado:", finalTranscriptRef.current);
      }

      const fullTranscript = (finalTranscriptRef.current + interimTranscript).trim();
      console.log("🎤 Transcripción completa:", fullTranscript);
      setCurrentTranscript(fullTranscript);

      if (finalTranscript) {
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }

        silenceTimerRef.current = setTimeout(() => {
          const textToSend = finalTranscriptRef.current.trim();
          console.log("⏱️ Timer de silencio - Texto a enviar:", textToSend);
          console.log("⏱️ isListeningRef.current:", isListeningRef.current);
          if (textToSend && isListeningRef.current) {
            console.log("✅ ENVIANDO pregunta:", textToSend);
            processVoiceInput(textToSend);
          } else {
            console.log("❌ No se envió - textToSend:", textToSend, "isListening:", isListeningRef.current);
          }
        }, 3000);
      }
    };

    recognition.onerror = (event) => {
      console.error("❌ Error en reconocimiento:", event.error);
      
      if (event.error === 'no-speech') {
        console.log("⚠️ No se detectó habla, continuando...");
        return;
      }
      
      if (event.error !== 'aborted') {
        setMessages((prev) => [...prev, { 
          sender: "bot", 
          text: `⚠️ Error: ${event.error}` 
        }]);
        setListening(false);
        isListeningRef.current = false;
        setCurrentTranscript("");
        finalTranscriptRef.current = "";
      }
    };

    recognition.onend = () => {
      console.log("🛑 Reconocimiento FINALIZADO");
      console.log("🛑 isListeningRef.current:", isListeningRef.current);
      console.log("🛑 isProcessing:", isProcessing);
      
      if (isListeningRef.current && !isProcessing) {
        try {
          console.log("♻️ Reiniciando reconocimiento...");
          setTimeout(() => {
            if (recognitionRef.current && isListeningRef.current) {
              recognition.start();
            }
          }, 100);
        } catch (e) {
          console.log("❌ No se pudo reiniciar:", e);
          setListening(false);
          isListeningRef.current = false;
        }
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, [isProcessing]);

  const sendBotMessage = (text) => {
    setMessages((prev) => [...prev, { sender: "bot", text }]);
    speakText(text);
  };

  const processVoiceInput = async (transcript) => {
    console.log("🎯 processVoiceInput llamado con:", transcript);
    
    if (!transcript) {
      console.log("❌ No hay transcript");
      return;
    }

    const textToSend = transcript.trim();
    if (!textToSend) {
      console.log("❌ textToSend está vacío");
      return;
    }

    if (!currentPdfUrl) {
      console.log("❌ No hay PDF URL");
      const errorMsg = "Primero selecciona un PDF";
      setMessages((prev) => [...prev, { sender: "bot", text: `⚠️ ${errorMsg}` }]);
      speakText(errorMsg);
      return;
    }

    console.log("✅ Todo OK - Procesando pregunta:", textToSend);

    // DETENER reconocimiento primero
    setListening(false);
    isListeningRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }

    // Mostrar pregunta del usuario
    setMessages((prev) => [...prev, { sender: "user", text: textToSend }]);
    setIsProcessing(true);

    // Mostrar "Analizando..."
    sendBotMessage("🤔 Analizando tu pregunta...");

    try {
      // Descargar el PDF desde la URL
      console.log("📥 Descargando PDF desde:", currentPdfUrl);
      const pdfResponse = await fetch(currentPdfUrl);
      const pdfBlob = await pdfResponse.blob();
      const pdfFile = new File([pdfBlob], `${totemName || 'totem'}.pdf`, { type: 'application/pdf' });

      const formData = new FormData();
      formData.append("file", pdfFile);
      formData.append("question", textToSend);

      console.log("📤 Enviando al backend:");
      console.log("  - PDF:", pdfFile.name);
      console.log("  - Pregunta:", textToSend);

      const res = await fetch("http://127.0.0.1:8000/ask", {
        method: "POST",
        body: formData,
      });

      console.log("📡 Status de respuesta:", res.status);

      if (!res.ok) {
        sendBotMessage("❌ Error de conexión con el servidor");
        throw new Error(`Error ${res.status}`);
      }

      const data = await res.json();
      console.log("📥 Respuesta recibida:", data);

      // Quitar "Analizando..."
      setMessages((prev) => prev.slice(0, -1));

      if (data.answer) {
        setMessages((prev) => [...prev, { sender: "bot", text: data.answer }]);
        speakText(data.answer);
      } else {
        const errorMsg = "No se recibió respuesta válida";
        setMessages((prev) => [...prev, { sender: "bot", text: `❌ ${errorMsg}` }]);
        speakText(errorMsg);
      }

      // Iniciar espera de 20 segundos
      console.log("⏳ Iniciando espera de 20 segundos...");
      setWaitingTime(20);
      
      for (let i = 20; i > 0; i--) {
        setWaitingTime(i);
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      setWaitingTime(0);
      console.log("✅ Espera terminada - listo para nueva pregunta");
      
    } catch (err) {
      console.error("❌ Error completo:", err);
      setMessages((prev) => prev.slice(0, -1));
      const errorMsg = `Error: ${err.message}`;
      setMessages((prev) => [...prev, { sender: "bot", text: `❌ ${errorMsg}` }]);
      speakText("Error de conexión con el servidor");
    } finally {
      setIsProcessing(false);
      finalTranscriptRef.current = "";
      setCurrentTranscript("");
    }
  };

  // Sistema de detección de manos automático
  useEffect(() => {
    if (!currentPdfUrl) return;

    const checkHandStatus = async () => {
      // NO DETECTAR si está esperando, escuchando, procesando o hablando
      if (waitingTime > 0 || listening || isProcessing || isSpeakingRef.current) {
        return;
      }

      try {
        const response = await fetch('http://127.0.0.1:8001/hand-status');
        const data = await response.json();

        if (data.hand_detected) {
          console.log("✋ Mano detectada - Iniciando reconocimiento automáticamente");
          
          if (recognitionRef.current && !listening && !isProcessing) {
            try {
              setCurrentTranscript("");
              finalTranscriptRef.current = "";
              
              console.log("🎤 INICIANDO reconocimiento...");
              
              // Pedir permisos de micrófono explícitamente
              navigator.mediaDevices.getUserMedia({ audio: true })
                .then(() => {
                  recognitionRef.current.start();
                  setListening(true);
                  isListeningRef.current = true;
                  
                  setMessages((prev) => [...prev, { 
                    sender: "bot", 
                    text: "🎙️ Escuchando... Habla ahora (se enviará tras 3 segundos de silencio)" 
                  }]);
                })
                .catch((err) => {
                  console.error("❌ Error accediendo al micrófono:", err);
                  setMessages((prev) => [...prev, { 
                    sender: "bot", 
                    text: "❌ No se pudo acceder al micrófono. Verifica los permisos." 
                  }]);
                });
            } catch (err) {
              console.error("❌ Error al iniciar:", err);
            }
          }
          
          // Resetear estado de mano
          await fetch('http://127.0.0.1:8001/reset-hand', { method: 'POST' });
        }
      } catch (error) {
        console.error("Error verificando estado de mano:", error);
      }
    };

    handCheckIntervalRef.current = setInterval(checkHandStatus, 500);

    return () => {
      if (handCheckIntervalRef.current) {
        clearInterval(handCheckIntervalRef.current);
      }
    };
  }, [currentPdfUrl, listening, isProcessing, waitingTime]);

  // Auto-scroll
  useEffect(() => {
    if (chatBoxRef.current) {
      chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
    }
  }, [messages]);

  // Mensaje inicial cuando hay PDF
  useEffect(() => {
    if (currentPdfUrl && messages.length === 0) {
      setMessages([
        { sender: "bot", text: "👋 saludame y preguntame algo   " }
      ]);
    }
  }, [currentPdfUrl, totemName]);

  return (
    <>
      {/* Botón flotante */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            border: 'none',
            color: 'white',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'transform 0.2s',
            zIndex: 9999
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          <MessageCircle size={28} />
        </button>
      )}

      {/* Ventana de chat */}
      {isOpen && (
        <div style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          width: isMinimized ? '300px' : '400px',
          height: isMinimized ? '60px' : '600px',
          background: 'white',
          borderRadius: '15px',
          boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 9999,
          overflow: 'hidden',
          transition: 'all 0.3s ease'
        }}>
          {/* Header del chat */}
          <div style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            padding: '15px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTopLeftRadius: '15px',
            borderTopRightRadius: '15px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <MessageCircle size={20} />
              <span style={{ fontWeight: 'bold' }}>🎤 tienes dudas?, te escucho </span>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  color: 'white',
                  cursor: 'pointer',
                  padding: '5px',
                  borderRadius: '5px',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <Minimize2 size={18} />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  color: 'white',
                  cursor: 'pointer',
                  padding: '5px',
                  borderRadius: '5px',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Indicador de espera */}
              {waitingTime > 0 && (
                <div style={{
                  background: '#fff3cd',
                  padding: '10px',
                  textAlign: 'center',
                  fontSize: '14px',
                  color: '#856404',
                  fontWeight: 'bold'
                }}>
                  ⏳ Esperando {waitingTime} segundos antes de detectar manos nuevamente...
                </div>
              )}

              {/* Transcripción en vivo */}
              {listening && (
                <div style={{
                  background: '#d1ecf1',
                  padding: '10px',
                  borderBottom: '1px solid #bee5eb'
                }}>
                  <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#0c5460' }}>
                    🎙️ Escuchando en tiempo real:
                  </div>
                  <div style={{ fontSize: '14px', color: '#0c5460', marginTop: '5px' }}>
                    {currentTranscript || "(Empieza a hablar...)"}
                  </div>
                  <div style={{ fontSize: '11px', color: '#0c5460', marginTop: '5px', fontStyle: 'italic' }}>
                    Se enviará automáticamente tras 3 segundos de silencio...
                  </div>
                </div>
              )}

              {/* Chat */}
              <div
                ref={chatBoxRef}
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: '15px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  background: '#f9f9f9'
                }}
              >
                {messages.length === 0 && (
                  <div style={{
                    textAlign: 'center',
                    color: '#999',
                    padding: '20px',
                    fontSize: '14px'
                  }}>
                    📁 Sube un PDF y muestra tu mano para comenzar a chatear por voz
                  </div>
                )}
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '10px 15px',
                      borderRadius: '10px',
                      maxWidth: '80%',
                      alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                      background: msg.sender === 'user' 
                        ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                        : '#f1f1f1',
                      color: msg.sender === 'user' ? 'white' : '#333',
                      fontSize: '14px',
                      lineHeight: '1.4',
                      boxShadow: '0 2px 5px rgba(0,0,0,0.1)'
                    }}
                  >
                    {msg.text}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};

export default ChatMinimized;