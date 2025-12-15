import React, { useState, useEffect, useRef } from 'react';
import './totem_institucion.css';

const TotemSystem = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [weather, setWeather] = useState({ temp: '--', condition: 'Cargando...' });
  const [chatActive, setChatActive] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  
  // Estados para totems
  const [totems, setTotems] = useState([]);
  const [currentTotemIndex, setCurrentTotemIndex] = useState(0);
  const [totemsLoading, setTotemsLoading] = useState(true);
  const [totemsError, setTotemsError] = useState(null);
  
  // Estados para multimedia
  const [multimediaResources, setMultimediaResources] = useState([]);
  const [multimediaLoading, setMultimediaLoading] = useState(false);
  
  // Estados para el sistema de voz
  const [voiceSystemStatus, setVoiceSystemStatus] = useState('idle');
  const [showVoiceMessage, setShowVoiceMessage] = useState(false);
  const [currentTranscription, setCurrentTranscription] = useState('');
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  
  const voiceSystemLoaded = useRef(false);
  const voiceStatusInterval = useRef(null);
  const autoRotateInterval = useRef(null);

  // Cargar totems desde la API
  useEffect(() => {
    const fetchTotems = async () => {
      try {
        setTotemsLoading(true);
        const response = await fetch('https://totem-admin.onrender.com/api/totems');
        const data = await response.json();
        
        if (data.success && data.data && data.data.length > 0) {
          setTotems(data.data);
          setTotemsError(null);
        } else {
          setTotemsError('No se encontraron totems');
        }
      } catch (error) {
        console.error('Error al cargar totems:', error);
        setTotemsError('Error al conectar con el servidor');
      } finally {
        setTotemsLoading(false);
      }
    };

    fetchTotems();
  }, []);

  // Auto-rotación de totems cada 60 segundos
  useEffect(() => {
    if (totems.length > 0) {
      // Limpiar intervalo anterior si existe
      if (autoRotateInterval.current) {
        clearInterval(autoRotateInterval.current);
      }

      // Crear nuevo intervalo
      autoRotateInterval.current = setInterval(() => {
        setCurrentTotemIndex((prev) => {
          const nextIndex = (prev + 1) % totems.length;
          console.log(`🔄 Auto-rotación: Totem ${prev + 1} → Totem ${nextIndex + 1}`);
          return nextIndex;
        });
      }, 60000); // 60 segundos

      // Limpiar al desmontar
      return () => {
        if (autoRotateInterval.current) {
          clearInterval(autoRotateInterval.current);
        }
      };
    }
  }, [totems]);

  // Cargar multimedia cuando cambia el totem actual
  useEffect(() => {
    const fetchMultimedia = async () => {
      if (!totems[currentTotemIndex]) return;
      
      const currentTotemId = totems[currentTotemIndex].id;
      console.log(`📡 Cargando multimedia para Totem ID: ${currentTotemId}`);
      
      try {
        setMultimediaLoading(true);
        const response = await fetch('https://totem-admin.onrender.com/api/multimedia');
        const data = await response.json();
        
        console.log('📦 Respuesta multimedia API:', data);
        
        if (data.success && data.data) {
          // Filtrar multimedia que pertenece al totem actual
          const totemMultimedia = data.data.filter(
            media => media.totem_id === currentTotemId
          );
          
          console.log(`✅ Multimedia encontrado (${totemMultimedia.length} archivos):`, totemMultimedia);
          setMultimediaResources(totemMultimedia);
        } else {
          console.log('⚠️ No hay multimedia disponible');
          setMultimediaResources([]);
        }
      } catch (error) {
        console.error('❌ Error al cargar multimedia:', error);
        setMultimediaResources([]);
      } finally {
        setMultimediaLoading(false);
      }
    };

    fetchMultimedia();
  }, [currentTotemIndex, totems]);

  // Actualizar reloj
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Obtener clima
  useEffect(() => {
    const getWeather = async (lat, lon) => {
      try {
        const response = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`
        );
        const data = await response.json();
        setWeather({
          temp: Math.round(data.current.temperature_2m),
          condition: getWeatherCondition(data.current.weather_code)
        });
      } catch {
        setWeather({ temp: '24', condition: 'Soleado' });
      }
    };

    const getWeatherCondition = (code) => {
      if (code === 0) return 'Despejado';
      if (code <= 3) return 'Parcialmente nublado';
      if (code <= 48) return 'Nublado';
      if (code <= 67) return 'Lluvia';
      if (code <= 77) return 'Nieve';
      if (code <= 99) return 'Tormenta';
      return 'Variable';
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => getWeather(pos.coords.latitude, pos.coords.longitude),
        () => setWeather({ temp: '24', condition: 'Soleado' })
      );
    }
  }, []);

  // Timer de carga inicial
  useEffect(() => {
    const loadingTimer = setTimeout(() => {
      setIsLoading(false);
    }, 3000);
    return () => clearTimeout(loadingTimer);
  }, []);

  // Detector de manos
  useEffect(() => {
    const checkHandDetection = async () => {
      try {
        const response = await fetch('http://127.0.0.1:8001/hand-status');
        const data = await response.json();
        
        if (data.hand_detected && !data.is_blocked && !chatActive && !voiceSystemLoaded.current) {
          console.log("✋ Mano detectada - Iniciando carga del sistema de voz...");
          setVoiceSystemStatus('loading');
          setShowVoiceMessage(true);
          voiceSystemLoaded.current = true;

          setTimeout(() => {
            setVoiceSystemStatus('ready');
            setShowVoiceMessage(true);
            
            fetch('http://127.0.0.1:8002/start-voice', { method: 'POST' })
              .then((res) => res.json())
              .then((data) => {
                console.log("🎤 Voice service:", data.status);
                if (data.status === 'started') {
                  voiceSystemLoaded.current = true;
                  setTimeout(() => {
                    setVoiceSystemStatus('listening');
                    startVoiceStatusPolling();
                  }, 1000);
                }
              })
              .catch((err) => console.error("Error al iniciar servicio de voz:", err));
          }, 3000);
        }
        
        setIsBlocked(data.is_blocked);
        setTimeRemaining(Math.ceil(data.time_remaining));
        
      } catch (error) {
        console.error('Error al verificar detección de manos:', error);
      }
    };

    const interval = setInterval(checkHandDetection, 500);
    return () => clearInterval(interval);
  }, [chatActive]);

  const startVoiceStatusPolling = () => {
    if (voiceStatusInterval.current) {
      clearInterval(voiceStatusInterval.current);
    }

    voiceStatusInterval.current = setInterval(async () => {
      try {
        const response = await fetch('http://127.0.0.1:8002/voice-status');
        const data = await response.json();
        
        if (data.active) {
          setCurrentTranscription(data.transcription);
          setIsProcessing(data.processing);
          
          if (data.answer && data.answer !== currentAnswer) {
            setCurrentAnswer(data.answer);
            setTimeout(() => {
              closeVoiceChat();
            }, 15000);
          }
        }
      } catch (error) {
        console.error('Error al verificar estado de voz:', error);
      }
    }, 500);
  };

  const closeVoiceChat = async () => {
    if (voiceStatusInterval.current) {
      clearInterval(voiceStatusInterval.current);
      voiceStatusInterval.current = null;
    }

    try {
      await fetch('http://127.0.0.1:8002/stop-voice', { method: 'POST' });
    } catch (error) {
      console.error('Error al detener voz:', error);
    }

    try {
      await fetch('http://127.0.0.1:8001/block-detector', { method: 'POST' });
    } catch (error) {
      console.error('Error al bloquear detector:', error);
    }

    setVoiceSystemStatus('idle');
    setShowVoiceMessage(false);
    setCurrentTranscription('');
    setCurrentAnswer('');
    setIsProcessing(false);
    voiceSystemLoaded.current = false;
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

  const renderMultimedia = () => {
    if (multimediaLoading) {
      return (
        <div className="loading-multimedia">
          <div className="spinner"></div>
          <p>Cargando recursos multimedia...</p>
        </div>
      );
    }

    if (!multimediaResources || multimediaResources.length === 0) {
      return (
        <div className="no-media-box">
          <p className="no-media-text">📄 Sin recursos multimedia disponibles</p>
        </div>
      );
    }

    return (
      <div className="multimedia-container">
        {multimediaResources.map((media, index) => {
          const mediaType = media.tipo_multimedia || media.tipo;
          console.log(`🎬 Renderizando multimedia ${index + 1}:`, { tipo: mediaType, url: media.url });
          
          return (
            <div key={media.id || index} className="media-item">
              {mediaType === 'video' && media.url && (
                <div className="media-wrapper">
                  <video 
                    src={media.url} 
                    controls 
                    className="media-video"
                    autoPlay={index === 0}
                  >
                    Tu navegador no soporta video HTML5
                  </video>
                  {media.titulo && <p className="media-title">{media.titulo}</p>}
                  {media.descripcion && <p className="media-description">{media.descripcion}</p>}
                </div>
              )}
              
              {mediaType === 'imagen' && media.url && (
                <div className="media-wrapper">
                  <img 
                    src={media.url} 
                    alt={media.titulo || 'Imagen'} 
                    className="media-image"
                  />
                  {media.titulo && <p className="media-title">{media.titulo}</p>}
                  {media.descripcion && <p className="media-description">{media.descripcion}</p>}
                </div>
              )}
              
              {mediaType === 'pdf' && media.url && (
                <div className="media-wrapper">
                  <iframe 
                    src={media.url} 
                    className="media-pdf"
                    title={media.titulo || 'PDF'}
                  />
                  {media.titulo && <p className="media-title">{media.titulo}</p>}
                  {media.descripcion && <p className="media-description">{media.descripcion}</p>}
                </div>
              )}

              {mediaType === 'audio' && media.url && (
                <div className="media-wrapper">
                  <audio 
                    src={media.url} 
                    controls 
                    className="media-audio"
                    autoPlay={index === 0}
                  >
                    Tu navegador no soporta audio HTML5
                  </audio>
                  {media.titulo && <p className="media-title">{media.titulo}</p>}
                  {media.descripcion && <p className="media-description">{media.descripcion}</p>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="container">
        <div className="top-bar">
          <div className="time-section">
            <div className="time">{formatTime(currentTime)}</div>
            <div className="date">{formatDate(currentTime)}</div>
          </div>
          
          <div className="economy-badge">
            <div className="economy-icon">💹</div>
            <div className="economy-info">
              <div className="economy-label">ECONOMÍA</div>
              <div className="economy-text">Economía digital alcanza nuevos récords de crecimiento</div>
            </div>
          </div>

          <div className="weather-section">
            <div className="weather-icon">🌤️</div>
            <div className="weather-info">
              <div className="temperature">{weather.temp}°C</div>
              <div className="condition">{weather.condition}</div>
            </div>
          </div>
        </div>

        <div className="main-content">
          <div className="loading-spinner">
            <div className="spinner"></div>
            <p className="loading-text">Cargando Sistema de Totems...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="top-bar">
        <div className="time-section">
          <div className="time">{formatTime(currentTime)}</div>
          <div className="date">{formatDate(currentTime)}</div>
        </div>
        
        <div className="economy-badge">
          <div className="economy-icon">💹</div>
          <div className="economy-info">
            <div className="economy-label">ECONOMÍA</div>
            <div className="economy-text">Economía digital alcanza nuevos récords de crecimiento</div>
          </div>
        </div>

        <div className="weather-section">
          <div className="weather-icon">🌤️</div>
          <div className="weather-info">
            <div className="temperature">{weather.temp}°C</div>
            <div className="condition">{weather.condition}</div>
          </div>
        </div>
      </div>

      <div className="main-content">
        {totemsLoading ? (
          <div className="loading-spinner">
            <div className="spinner"></div>
            <p className="loading-text">Cargando totems...</p>
          </div>
        ) : totemsError ? (
          <div className="error-box">
            <p className="error-text">⚠️ {totemsError}</p>
          </div>
        ) : currentTotem ? (
          <>
            <div 
              className="header-section" 
              style={{ backgroundColor: currentTotem.color || '#3498db' }}
            >
              <div className="back-icon">⟲</div>
              <div className="title-wrapper">
                <h1 className="title">{currentTotem.nombre_to}</h1>
                <p className="subtitle">{currentTotem.ubicacion}</p>
                <div className="totem-info">
                  <span className="badge">{currentTotem.institucion?.nombre}</span>
                  <span 
                    className="badge" 
                    style={{ backgroundColor: currentTotem.categoria?.color }}
                  >
                    {currentTotem.categoria?.nombre}
                  </span>
                  <span className="badge">{currentTotem.region?.nombre}</span>
                </div>
              </div>
              <div className="menu-icon">💡</div>
            </div>

            <div className="info-display">
              {/* Renderizar multimedia del totem */}
              {renderMultimedia()}

              {/* Descripción del totem */}
              {currentTotem.descripcion && (
                <div className="description-box">
                  <h3 className="description-title">Descripción</h3>
                  <p className="description-text">{currentTotem.descripcion}</p>
                </div>
              )}

              {/* Contenido de texto adicional */}
              {currentTotem.contenido_texto && (
                <div className="text-content">
                  <p>{currentTotem.contenido_texto}</p>
                </div>
              )}

              {/* Navegación entre totems */}
              {totems.length > 1 && (
                <>
                  <button className="nav-button nav-left" onClick={handlePrevTotem}>
                    ‹
                  </button>
                  <button className="nav-button nav-right" onClick={handleNextTotem}>
                    ›
                  </button>
                  <div className="totem-counter">
                    {currentTotemIndex + 1} / {totems.length}
                  </div>
                </>
              )}
            </div>

            {/* Información adicional del totem */}
            <div className="totem-details">
              <div className="detail-card">
                <span className="detail-icon">🏛️</span>
                <div>
                  <div className="detail-label">Plantilla</div>
                  <div className="detail-value">{currentTotem.plantilla?.nombre}</div>
                </div>
              </div>
              
              {currentTotem.mostrar_chat && (
                <div className="detail-card">
                  <span className="detail-icon">💬</span>
                  <div>
                    <div className="detail-label">Chat</div>
                    <div className="detail-value">Activo</div>
                  </div>
                </div>
              )}
              
              {currentTotem.mostrar_notificaciones && (
                <div className="detail-card">
                  <span className="detail-icon">🔔</span>
                  <div>
                    <div className="detail-label">Notificaciones</div>
                    <div className="detail-value">Activas</div>
                  </div>
                </div>
              )}

              <div className="detail-card">
                <span className="detail-icon">🔄</span>
                <div>
                  <div className="detail-label">Actualización</div>
                  <div className="detail-value">{currentTotem.intervalo_actualizacion}s</div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="error-box">
            <p className="error-text">No hay totems disponibles</p>
          </div>
        )}

        {/* Sistema de voz */}
        {showVoiceMessage && (
          <div className="voice-system-message">
            {voiceSystemStatus === 'loading' && (
              <div className="loading-message">
                <div className="spinner"></div>
                <p>Cargando sistema, espere...</p>
              </div>
            )}

            {voiceSystemStatus === 'ready' && (
              <div className="ready-message">
                <p>Sistema listo. 🎤 Esperando tu pregunta...</p>
              </div>
            )}

            {voiceSystemStatus === 'listening' && (
              <div className="chat-voice-container">
                <div className="chat-voice-header">
                  <div className="mic-listening-icon">🎤</div>
                  <h3>Asistente de Voz Activo</h3>
                  <button className="close-voice-btn" onClick={closeVoiceChat}>✕</button>
                </div>

                <div className="transcription-section">
                  <div className="section-label">
                    <span className="label-icon">👤</span>
                    <span>Tu pregunta:</span>
                  </div>
                  <div className="transcription-box">
                    {currentTranscription ? (
                      <p className="transcription-text">{currentTranscription}</p>
                    ) : (
                      <p className="placeholder-text">Escuchando...</p>
                    )}
                  </div>
                </div>

                {isProcessing && (
                  <div className="processing-indicator">
                    <div className="processing-spinner"></div>
                    <p>Procesando tu pregunta...</p>
                  </div>
                )}

                {currentAnswer && (
                  <div className="answer-section">
                    <div className="section-label">
                      <span className="label-icon">🤖</span>
                      <span>Respuesta:</span>
                    </div>
                    <div className="answer-box">
                      <p className="answer-text">{currentAnswer}</p>
                    </div>
                  </div>
                )}

                <div className="audio-visualizer">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div 
                      key={i} 
                      className="audio-bar"
                      style={{ animationDelay: `${(i-1) * 0.1}s` }}
                    ></div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {isBlocked && (
          <div className="blocked-section">
            <div className="blocked-text">
              ⏳ Sistema bloqueado temporalmente
              <br />
              Tiempo restante: {timeRemaining} segundos
            </div>
          </div>
        )}
      </div>

      <div className="chat-hint">
        <span className="chat-hint-text">¡Salúdame con la mano y actívame!</span>
        <button className="floating-chat-button" onClick={() => setChatActive(!chatActive)}>
          <span className="chat-icon">💬</span>
        </button>
      </div>
    </div>
  );
};

export default TotemSystem;