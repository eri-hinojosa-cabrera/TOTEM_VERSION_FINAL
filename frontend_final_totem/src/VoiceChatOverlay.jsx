import React, { useState, useEffect, useRef } from "react";
import { ArrowLeft, Info, Video } from "lucide-react";

// ============================================================================
// COMPONENTE OVERLAY DE VOZ
// ============================================================================
const VoiceChatOverlay = ({ visible, onClose, pdfUrl, totemName }) => {
  const [status, setStatus] = useState("idle");
  const [transcription, setTranscription] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [processing, setProcessing] = useState(false);

  const intervalRef = useRef(null);

  useEffect(() => {
    if (visible && status === "idle") {
      startVoiceSystem();
    }
    
    if (!visible) {
      stopVoiceSystem();
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [visible]);

  const startVoiceSystem = async () => {
    setStatus("starting");
    setTranscription("");
    setQuestion("");
    setAnswer("");
    setProcessing(false);

    try {
      const res = await fetch("http://127.0.0.1:8002/start-voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pdf_url: pdfUrl }),
      });
      
      const data = await res.json();

      if (data.status === "started") {
        setStatus("listening");
        startPolling();
      } else {
        setStatus("error");
        console.error("Error al iniciar voz:", data);
      }
    } catch (e) {
      console.error("Error conectando al servicio de voz:", e);
      setStatus("error");
    }
  };

  const stopVoiceSystem = async () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    try {
      await fetch("http://127.0.0.1:8002/stop-voice", { method: "POST" });
    } catch (e) {
      console.error("Error al detener voz:", e);
    }

    setStatus("idle");
    setTranscription("");
    setQuestion("");
    setAnswer("");
    setProcessing(false);
  };

  const startPolling = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    intervalRef.current = setInterval(async () => {
      try {
        const response = await fetch("http://127.0.0.1:8002/voice-status");
        const data = await response.json();

        if (!data.active) {
          handleClose();
          return;
        }

        if (data.transcription && data.transcription !== transcription) {
          setTranscription(data.transcription);
        }

        if (data.transcription && data.transcription.split(" ").length >= 3) {
          setQuestion(data.transcription);
        }

        setProcessing(data.processing);

        if (data.answer && data.answer !== answer) {
          setAnswer(data.answer);
          setTimeout(() => {
            handleClose();
          }, 15000);
        }
      } catch (e) {
        console.error("Error en polling:", e);
        handleClose();
      }
    }, 500);
  };

  const handleClose = () => {
    stopVoiceSystem();
    onClose();
  };

  if (!visible) return null;

  return (
    <div
      style={{
        position: "fixed",
        bottom: "20px",
        right: "20px",
        width: "450px",
        maxHeight: "85vh",
        overflowY: "auto",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        borderRadius: "20px",
        padding: "25px",
        color: "white",
        boxShadow: "0 10px 40px rgba(0,0,0,0.4)",
        zIndex: 999999,
      }}
    >
      {/* Header */}
      <div style={{ 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center",
        marginBottom: 20 
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ 
            fontSize: 32,
            animation: status === "listening" ? "pulse 1.5s infinite" : "none"
          }}>
            🎤
          </span>
          <h3 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
            Asistente de Voz
          </h3>
        </div>
        <button
          onClick={handleClose}
          style={{
            background: "rgba(255,255,255,0.2)",
            border: "none",
            width: 40,
            height: 40,
            borderRadius: "50%",
            fontSize: 20,
            fontWeight: "bold",
            color: "white",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          ✕
        </button>
      </div>

      {/* PDF Info */}
      <div
        style={{
          background: "rgba(255,255,255,0.15)",
          padding: 12,
          borderRadius: 12,
          marginBottom: 20,
        }}
      >
        <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 5 }}>
          📄 Consultando PDF:
        </div>
        <div style={{ fontSize: 14, fontWeight: 600 }}>{totemName}</div>
      </div>

      {/* Starting */}
      {status === "starting" && (
        <div style={{ 
          textAlign: "center", 
          padding: 20,
          background: "rgba(255,255,255,0.1)",
          borderRadius: 12 
        }}>
          <div style={{ 
            width: 40, 
            height: 40, 
            border: "4px solid rgba(255,255,255,0.3)",
            borderTop: "4px solid white",
            borderRadius: "50%",
            margin: "0 auto 15px",
            animation: "spin 1s linear infinite"
          }}></div>
          <p style={{ margin: 0, fontSize: 15 }}>Iniciando micrófono...</p>
        </div>
      )}

      {/* Error */}
      {status === "error" && (
        <div style={{ 
          padding: 20,
          background: "rgba(231, 76, 60, 0.2)",
          borderRadius: 12,
          textAlign: "center"
        }}>
          <p style={{ margin: 0, fontSize: 15 }}>
            ❌ Error al conectar con el servicio de voz
          </p>
        </div>
      )}

      {/* Listening */}
      {status === "listening" && (
        <>
          <div style={{ marginBottom: 20 }}>
            <div style={{ 
              fontSize: 14, 
              marginBottom: 8, 
              fontWeight: 500,
              opacity: 0.9 
            }}>
              🎧 Escuchando en vivo:
            </div>
            <div
              style={{
                background: "white",
                color: "#333",
                minHeight: 70,
                borderRadius: 12,
                padding: 15,
                fontSize: 16,
                lineHeight: 1.5
              }}
            >
              {transcription || (
                <span style={{ color: "#999", fontStyle: "italic" }}>
                  Habla ahora...
                </span>
              )}
            </div>
          </div>

          {question && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ 
                fontSize: 14, 
                marginBottom: 8, 
                fontWeight: 500,
                opacity: 0.9 
              }}>
                🧠 Pregunta detectada:
              </div>
              <div
                style={{
                  background: "#e3f2fd",
                  borderLeft: "4px solid #2196f3",
                  color: "#0d47a1",
                  padding: 12,
                  borderRadius: 8,
                  fontSize: 15,
                  lineHeight: 1.5,
                  fontWeight: 500
                }}
              >
                {question}
              </div>
            </div>
          )}

          {processing && (
            <div
              style={{
                padding: 20,
                background: "rgba(255,255,255,0.1)",
                borderRadius: 12,
                textAlign: "center",
              }}
            >
              <div style={{ 
                width: 40, 
                height: 40, 
                border: "4px solid rgba(255,255,255,0.3)",
                borderTop: "4px solid white",
                borderRadius: "50%",
                margin: "0 auto 15px",
                animation: "spin 1s linear infinite"
              }}></div>
              <p style={{ margin: 0, fontSize: 15 }}>
                🤖 Buscando respuesta en el PDF...
              </p>
            </div>
          )}

          {answer && (
            <div style={{ marginTop: 20 }}>
              <div style={{ 
                fontSize: 14, 
                marginBottom: 8, 
                fontWeight: 500,
                opacity: 0.9 
              }}>
                💬 Respuesta:
              </div>
              <div
                style={{
                  background: "#c8e6c9",
                  borderLeft: "4px solid #4caf50",
                  color: "#1b5e20",
                  padding: 15,
                  borderRadius: 8,
                  fontSize: 15,
                  lineHeight: 1.6,
                }}
              >
                {answer}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================
const TotemsByInstitution = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [weather, setWeather] = useState({ temp: '--', condition: 'Cargando...' });
  const [isBlocked, setIsBlocked] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  
  const [totems, setTotems] = useState([]);
  const [currentTotemIndex, setCurrentTotemIndex] = useState(0);
  const [totemsLoading, setTotemsLoading] = useState(true);
  const [totemsError, setTotemsError] = useState(null);
  const [institutionName, setInstitutionName] = useState('Universidad Demo');
  
  const [multimediaResources, setMultimediaResources] = useState([]);
  const [multimediaLoading, setMultimediaLoading] = useState(false);
  
  const [showVoiceChat, setShowVoiceChat] = useState(false);
  const [showFullDetails, setShowFullDetails] = useState(false);
  
  const handCheckInterval = useRef(null);
  const autoRotateInterval = useRef(null);
  const cooldownRef = useRef(false);

  // Datos de ejemplo para demostración
  useEffect(() => {
    const loadDemoData = () => {
      setTotems([
        {
          id: 1,
          nombre_to: "Edificio Central - Historia",
          descripcion: "Información histórica del edificio principal de la universidad",
          ubicacion: "Campus Principal, Edificio A",
          color: "#3498db",
          activo: true,
          chatpdf_url: "https://example.com/edificio-central.pdf",
          institucion: { nombre: "Universidad Demo" },
          categoria: { nombre: "Historia", color: "#e74c3c" },
          region: { nombre: "La Paz" }
        },
        {
          id: 2,
          nombre_to: "Biblioteca Central",
          descripcion: "Guía completa de servicios y recursos de la biblioteca",
          ubicacion: "Campus Principal, Edificio B",
          color: "#9b59b6",
          activo: true,
          chatpdf_url: "https://example.com/biblioteca.pdf",
          institucion: { nombre: "Universidad Demo" },
          categoria: { nombre: "Servicios", color: "#3498db" },
          region: { nombre: "La Paz" }
        }
      ]);
      setTotemsLoading(false);
      setIsLoading(false);
    };

    setTimeout(loadDemoData, 1000);
  }, []);

  // Reloj en tiempo real
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Clima
  useEffect(() => {
    setWeather({ temp: '24', condition: 'Soleado' });
  }, []);

  // Auto-rotación de tótems
  useEffect(() => {
    if (totems.length > 1) {
      if (autoRotateInterval.current) {
        clearInterval(autoRotateInterval.current);
      }

      autoRotateInterval.current = setInterval(() => {
        setCurrentTotemIndex((prev) => (prev + 1) % totems.length);
      }, 60000);

      return () => {
        if (autoRotateInterval.current) {
          clearInterval(autoRotateInterval.current);
        }
      };
    }
  }, [totems]);

  // Detección de mano
  useEffect(() => {
    const checkHandDetection = async () => {
      try {
        const response = await fetch('http://127.0.0.1:8001/hand-status');
        const data = await response.json();

        setIsBlocked(data.is_blocked);
        setTimeRemaining(Math.ceil(data.time_remaining));

        if (
          data.hand_detected &&
          !data.is_blocked &&
          !showVoiceChat &&
          !cooldownRef.current
        ) {
          console.log("👋 Mano detectada - Abriendo chat de voz");
          
          cooldownRef.current = true;
          setTimeout(() => { 
            cooldownRef.current = false; 
          }, 3000);

          setShowVoiceChat(true);
        }
      } catch (error) {
        console.error("Error al verificar mano:", error);
      }
    };

    handCheckInterval.current = setInterval(checkHandDetection, 600);
    
    return () => {
      if (handCheckInterval.current) {
        clearInterval(handCheckInterval.current);
      }
    };
  }, [showVoiceChat]);

  const handleCloseVoiceChat = async () => {
    setShowVoiceChat(false);
    
    try {
      await fetch('http://127.0.0.1:8001/reset-hand', { method: 'POST' });
    } catch (e) {
      console.error("Error al resetear mano:", e);
    }

    cooldownRef.current = true;
    setTimeout(() => { 
      cooldownRef.current = false; 
    }, 2000);
  };

  const handleNextTotem = () => {
    setCurrentTotemIndex((prev) => (prev + 1) % totems.length);
  };

  const handlePrevTotem = () => {
    setCurrentTotemIndex((prev) => (prev - 1 + totems.length) % totems.length);
  };

  const formatTime = (date) =>
    date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

  const formatDate = (date) => {
    const days = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
    const months = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    return `${days[date.getDay()]}, ${date.getDate()} de ${months[date.getMonth()]} de ${date.getFullYear()}`;
  };

  const currentTotem = totems[currentTotemIndex];

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '20px' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ background: 'white', borderRadius: '16px', padding: '40px', textAlign: 'center' }}>
            <div style={{ 
              width: '60px', 
              height: '60px', 
              border: '6px solid #f3f3f3',
              borderTop: '6px solid #667eea',
              borderRadius: '50%',
              margin: '0 auto 30px',
              animation: 'spin 1s linear infinite'
            }}></div>
            <p style={{ fontSize: '20px', color: '#2c3e50' }}>Cargando Tótems...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '20px' }}>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.7; transform: scale(1.05); }
        }
      `}</style>
      
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* Barra Superior */}
        <div style={{ 
          background: 'white', 
          borderRadius: '16px', 
          padding: '20px 30px',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
        }}>
          <div>
            <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#2c3e50' }}>
              {formatTime(currentTime)}
            </div>
            <div style={{ fontSize: '14px', color: '#7f8c8d', marginTop: '5px' }}>
              {formatDate(currentTime)}
            </div>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '15px 25px', background: '#f8f9fa', borderRadius: '12px' }}>
            <span style={{ fontSize: '24px' }}>💹</span>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#3498db' }}>ECONOMÍA</div>
              <div style={{ fontSize: '13px', color: '#2c3e50' }}>Mercados estables hoy</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ fontSize: '32px' }}>🌤️</span>
            <div>
              <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#2c3e50' }}>
                {weather.temp}°C
              </div>
              <div style={{ fontSize: '13px', color: '#7f8c8d' }}>{weather.condition}</div>
            </div>
          </div>
        </div>

        {currentTotem && (
          <>
            {/* Header del Tótem */}
            <div style={{ 
              background: currentTotem.color,
              borderRadius: '16px',
              padding: '30px',
              marginBottom: '20px',
              boxShadow: '0 6px 20px rgba(0,0,0,0.15)',
              color: 'white'
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '20px' }}>
                <div style={{ flex: 1 }}>
                  <h1 style={{ fontSize: '36px', margin: '0 0 10px 0', fontWeight: '700' }}>
                    {currentTotem.nombre_to}
                  </h1>
                  <p style={{ fontSize: '18px', opacity: 0.9, margin: '0 0 15px 0' }}>
                    📍 {currentTotem.ubicacion}
                  </p>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{ 
                      background: 'rgba(255,255,255,0.25)', 
                      padding: '6px 16px', 
                      borderRadius: '20px',
                      fontSize: '14px',
                      fontWeight: '500'
                    }}>
                      🏛️ {institutionName}
                    </span>
                    <span style={{ 
                      background: currentTotem.activo ? '#27ae60' : '#e74c3c',
                      padding: '6px 16px', 
                      borderRadius: '20px',
                      fontSize: '14px',
                      fontWeight: '500'
                    }}>
                      {currentTotem.activo ? '✅ Activo' : '⏸️ Inactivo'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => setShowFullDetails(!showFullDetails)}
                  style={{
                    background: 'rgba(255,255,255,0.2)',
                    border: 'none',
                    borderRadius: '50%',
                    width: '50px',
                    height: '50px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: 'white'
                  }}
                >
                  <Info size={28} />
                </button>
              </div>
            </div>

            {/* Contenido Principal */}
            <div style={{
              background: 'white',
              borderRadius: '16px',
              padding: '30px',
              marginBottom: '20px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }}>
              {currentTotem.descripcion && (
                <div style={{ marginBottom: '30px', padding: '20px', background: '#f8f9fa', borderRadius: '12px' }}>
                  <h3 style={{ fontSize: '20px', color: '#2c3e50', marginBottom: '12px' }}>
                    📝 Descripción
                  </h3>
                  <p style={{ fontSize: '16px', color: '#495057', lineHeight: '1.6' }}>
                    {currentTotem.descripcion}
                  </p>
                </div>
              )}

              {/* Navegación */}
              {totems.length > 1 && (
                <div style={{ marginTop: '30px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '20px' }}>
                  <button 
                    onClick={handlePrevTotem}
                    style={{
                      background: '#667eea',
                      border: 'none',
                      borderRadius: '50%',
                      width: '50px',
                      height: '50px',
                      color: 'white',
                      fontSize: '28px',
                      cursor: 'pointer',
                      boxShadow: '0 4px 8px rgba(0,0,0,0.2)'
                    }}
                  >
                    ‹
                  </button>
                  <div style={{
                    padding: '12px 24px',
                    background: '#f8f9fa',
                    borderRadius: '25px',
                    fontSize: '18px',
                    fontWeight: '600',
                    color: '#2c3e50'
                  }}>
                    {currentTotemIndex + 1} / {totems.length}
                  </div>
                  <button 
                    onClick={handleNextTotem}
                    style={{
                      background: '#667eea',
                      border: 'none',
                      borderRadius: '50%',
                      width: '50px',
                      height: '50px',
                      color: 'white',
                      fontSize: '28px',
                      cursor: 'pointer',
                      boxShadow: '0 4px 8px rgba(0,0,0,0.2)'
                    }}
                  >
                    ›
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {/* Indicador inferior */}
        <div style={{
          position: 'fixed',
          bottom: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'white',
          padding: '15px 35px',
          borderRadius: '30px',
          boxShadow: '0 6px 20px rgba(0,0,0,0.2)',
          display: 'flex',
          alignItems: 'center',
          gap: '15px',
          zIndex: 999
        }}>
          {isBlocked ? (
            <>
              <span style={{ fontSize: '24px' }}>🚫</span>
              <span style={{ fontSize: '15px', color: '#e74c3c', fontWeight: '500' }}>
                Espera {timeRemaining}s para usar el sistema de voz
              </span>
            </>
          ) : showVoiceChat ? (
            <>
              <span style={{ fontSize: '24px' }}>🎤</span>
              <span style={{ fontSize: '15px', color: '#27ae60', fontWeight: '500' }}>
                Sistema de voz activo
              </span>
            </>
          ) : (
            <>
              <span style={{ fontSize: '24px', animation: 'pulse 2s infinite' }}>👋</span>
              <span style={{ fontSize: '15px', color: '#2c3e50', fontWeight: '500' }}>
                ¡Saluda con la mano para activar el asistente de voz!
              </span>
              <div style={{
                background: '#667eea',
                borderRadius: '50%',
                width: '45px',
                height: '45px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px'
              }}>
                💬
              </div>
            </>
          )}
        </div>
      </div>

      {/* Overlay de Voz */}
      <VoiceChatOverlay
        visible={showVoiceChat}
        onClose={handleCloseVoiceChat}
        pdfUrl={currentTotem?.chatpdf_url || ""}
        totemName={currentTotem?.nombre_to || "Tótem"}
      />
    </div>
  );
};

export default TotemsByInstitution;