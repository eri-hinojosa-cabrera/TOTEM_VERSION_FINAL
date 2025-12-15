import React, { useState, useEffect, useRef } from "react";
import { ArrowLeft, Info } from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import ChatMinimized from "./chatMinimized";

const TotemsByInstitution = () => {
  const { institutionId } = useParams();
  const navigate = useNavigate();

  const [currentTime, setCurrentTime] = useState(new Date());
  const [weather, setWeather] = useState({ temp: '--', condition: 'Cargando...' });
  const [isLoading, setIsLoading] = useState(true);
  
  const [totems, setTotems] = useState([]);
  const [currentTotemIndex, setCurrentTotemIndex] = useState(0);
  const [totemsLoading, setTotemsLoading] = useState(true);
  const [totemsError, setTotemsError] = useState(null);
  const [institutionName, setInstitutionName] = useState('');

  const [multimediaResources, setMultimediaResources] = useState([]);
  const [multimediaLoading, setMultimediaLoading] = useState(false);
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  
  const [showFullDetails, setShowFullDetails] = useState(false);

  const currentTotem = totems[currentTotemIndex] || null;

  const autoRotateInterval = useRef(null);
  const mediaRotateInterval = useRef(null);

  // Obtener URL del PDF actual
  const currentPdfUrl = multimediaResources.find(media => 
    (media.tipo_multimedia === 'pdf' || media.tipo === 'pdf')
  )?.url || null;

  useEffect(() => {
    const fetchTotems = async () => {
      try {
        setTotemsLoading(true);

        const res = await fetch("https://totem-admin.onrender.com/api/totems");
        const data = await res.json();

        if (!data.success) throw new Error("Error en el servidor");

        const filtered = data.data.filter(
          (t) => t.institucion_id == institutionId
        );

        setTotems(filtered);

        if (filtered.length === 0) {
          setTotemsError("No existen tótems para esta institución.");
        }

        if (filtered[0]?.institucion) {
          setInstitutionName(filtered[0].institucion.nombre);
        }

      } catch (err) {
        setTotemsError("Error al cargar los tótems.");
      } finally {
        setTotemsLoading(false);
        setIsLoading(false);
      }
    };

    if (institutionId) {
      fetchTotems();
    }
  }, [institutionId]);

  // AUTO-ROTACIÓN DE TÓTEMS (cada 60 segundos)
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

  // AUTO-ROTACIÓN DE MULTIMEDIA (cada 10 segundos)
  useEffect(() => {
    if (multimediaResources.length > 1) {
      if (mediaRotateInterval.current) {
        clearInterval(mediaRotateInterval.current);
      }

      mediaRotateInterval.current = setInterval(() => {
        setCurrentMediaIndex((prev) => (prev + 1) % multimediaResources.length);
      }, 10000);

      return () => {
        if (mediaRotateInterval.current) {
          clearInterval(mediaRotateInterval.current);
        }
      };
    }
  }, [multimediaResources]);

  // CARGAR MULTIMEDIA DEL TÓTEM ACTUAL
  useEffect(() => {
    const fetchMultimedia = async () => {
      if (!totems[currentTotemIndex]) return;
      
      const currentTotemId = totems[currentTotemIndex].id;
      
      try {
        setMultimediaLoading(true);

        setCurrentMediaIndex(0);

        if (mediaRotateInterval.current) {
          clearInterval(mediaRotateInterval.current);
        }

        const response = await fetch('https://totem-admin.onrender.com/api/multimedia');
        const data = await response.json();
        
        if (data.success && data.data) {
          const totemMultimedia = data.data.filter(
            media => media.totem_id === currentTotemId
          );
          setMultimediaResources(totemMultimedia);
        } else {
          setMultimediaResources([]);
        }
      } catch (error) {
        console.error('Error al cargar multimedia:', error);
        setMultimediaResources([]);
      } finally {
        setMultimediaLoading(false);
      }
    };

    fetchMultimedia();
  }, [currentTotemIndex, totems]);

  // RELOJ EN TIEMPO REAL
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // OBTENER CLIMA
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

  // NAVEGACIÓN DE TÓTEMS
  const handleNextTotem = () => {
    setCurrentTotemIndex((prev) => (prev + 1) % totems.length);
  };

  const handlePrevTotem = () => {
    setCurrentTotemIndex((prev) => (prev - 1 + totems.length) % totems.length);
  };

  // NAVEGACIÓN DE MULTIMEDIA
  const handleNextMedia = () => {
    setCurrentMediaIndex((prev) => (prev + 1) % multimediaResources.length);
  };

  const handlePrevMedia = () => {
    setCurrentMediaIndex((prev) => (prev - 1 + multimediaResources.length) % multimediaResources.length);
  };

  const handleBackToInstitutions = () => {
    navigate('/selection');
  };

  // FUNCIONES DE FORMATO
  const formatTime = (date) =>
    date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

  const formatDate = (date) => {
    const days = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
    const months = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    return `${days[date.getDay()]}, ${date.getDate()} de ${months[date.getMonth()]} de ${date.getFullYear()}`;
  };

  // RENDERIZAR MULTIMEDIA COMO CARRUSEL
  const renderMultimedia = () => {
    if (multimediaLoading) {
      return (
        <div className="loading-multimedia">
          <div className="spinner"></div>
          <p className="loading-text">Cargando recursos multimedia...</p>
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

    const currentMedia = multimediaResources[currentMediaIndex];
    const mediaType = currentMedia.tipo_multimedia || currentMedia.tipo;

    return (
      <div className="multimedia-container">
        <div className="media-item">
          <div className="media-wrapper">
            {mediaType === 'video' && currentMedia.url && (
              <video 
                src={currentMedia.url} 
                controls 
                className="media-video"
                autoPlay
                key={currentMedia.id}
              />
            )}
            
            {mediaType === 'imagen' && currentMedia.url && (
              <img 
                src={currentMedia.url} 
                alt={currentMedia.titulo || 'Imagen'} 
                className="media-image"
              />
            )}
            
            {mediaType === 'pdf' && currentMedia.url && (
              <iframe 
                src={currentMedia.url} 
                className="media-pdf"
                title={currentMedia.titulo || 'PDF'}
              />
            )}

            {mediaType === 'audio' && currentMedia.url && (
              <audio 
                src={currentMedia.url} 
                controls 
                className="media-audio"
                autoPlay
                key={currentMedia.id}
              />
            )}
          </div>
          
          {currentMedia.titulo && (
            <h4 className="media-title">{currentMedia.titulo}</h4>
          )}
          {currentMedia.descripcion && (
            <p className="media-description">{currentMedia.descripcion}</p>
          )}
        </div>

        {multimediaResources.length > 1 && (
          <>
            <button 
              onClick={handlePrevMedia}
              className="nav-button nav-left"
            >
              ‹
            </button>
            <button 
              onClick={handleNextMedia}
              className="nav-right nav-button"
            >
              ›
            </button>
            <div className="totem-counter">
              {currentMediaIndex + 1} / {multimediaResources.length}
            </div>
          </>
        )}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="container">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p className="loading-text">Cargando Tótems de {institutionName}...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      {/* BARRA SUPERIOR */}
      <div className="top-bar">
        <div className="time-section">
          <div className="time">{formatTime(currentTime)}</div>
          <div className="date">{formatDate(currentTime)}</div>
        </div>
        
        <div className="economy-badge">
          <span className="economy-icon">💹</span>
          <div className="economy-info">
            <div className="economy-label">ECONOMÍA</div>
            <div className="economy-text">Economía digital alcanza nuevos récords</div>
          </div>
        </div>

        <div className="weather-section">
          <span className="weather-icon">🌤️</span>
          <div className="weather-info">
            <div className="temperature">{weather.temp}°C</div>
            <div className="condition">{weather.condition}</div>
          </div>
        </div>
      </div>

      {/* CONTENIDO PRINCIPAL */}
      <div className="main-content">
        {totemsLoading ? (
          <div className="loading-spinner">
            <div className="spinner"></div>
            <p className="loading-text">Cargando totems...</p>
          </div>
        ) : totemsError ? (
          <div className="error-box">
            <p className="error-text">⚠️ {totemsError}</p>
            <button onClick={handleBackToInstitutions} className="btn-back-to-institutions">
              <ArrowLeft size={18} />
              Volver a Instituciones
            </button>
          </div>
        ) : currentTotem ? (
          <>
            {/* HEADER DEL TÓTEM */}
            <div className="header-section" style={{ backgroundColor: currentTotem.color || '#3498db' }}>
              <div className="back-icon" onClick={handleBackToInstitutions}>
                <ArrowLeft size={32} />
              </div>
              
              <div className="title-wrapper">
                <h1 className="title">{currentTotem.nombre_to}</h1>
                <p className="subtitle">📍 {currentTotem.ubicacion}</p>
                <div className="totem-info">
                  <span className="badge">🏛️ {institutionName}</span>
                  {currentTotem.categoria && (
                    <span className="badge" style={{ backgroundColor: currentTotem.categoria.color }}>
                      📁 {currentTotem.categoria.nombre}
                    </span>
                  )}
                  {currentTotem.region && (
                    <span className="badge">🌍 {currentTotem.region.nombre}</span>
                  )}
                  <span className="badge" style={{ backgroundColor: currentTotem.activo ? '#27ae60' : '#e74c3c' }}>
                    {currentTotem.activo ? '✅ Activo' : '⏸️ Inactivo'}
                  </span>
                </div>
              </div>

              <div className="menu-icon" onClick={() => setShowFullDetails(!showFullDetails)}>
                <Info size={32} />
              </div>
            </div>

            {/* PANEL DE DETALLES COMPLETOS */}
            {showFullDetails && (
              <div className="totem-details">
                <div className="detail-card">
                  <span className="detail-icon">🆔</span>
                  <div>
                    <div className="detail-label">ID del Tótem</div>
                    <div className="detail-value">#{currentTotem.id}</div>
                  </div>
                </div>
                
                <div className="detail-card">
                  <span className="detail-icon">📝</span>
                  <div>
                    <div className="detail-label">Descripción</div>
                    <div className="detail-value">{currentTotem.descripcion || 'Sin descripción'}</div>
                  </div>
                </div>

                <div className="detail-card">
                  <span className="detail-icon">🎨</span>
                  <div>
                    <div className="detail-label">Color</div>
                    <div className="detail-value">{currentTotem.color}</div>
                  </div>
                </div>

                <div className="detail-card">
                  <span className="detail-icon">🏢</span>
                  <div>
                    <div className="detail-label">Institución</div>
                    <div className="detail-value">{currentTotem.institucion?.nombre || 'No especificada'}</div>
                  </div>
                </div>
              </div>
            )}

            {/* DESCRIPCIÓN */}
            {currentTotem.descripcion && (
              <div className="description-box">
                <h3 className="description-title">📝 Descripción</h3>
                <p className="description-text">{currentTotem.descripcion}</p>
              </div>
            )}

            {/* DISPLAY DE MULTIMEDIA */}
            <div className="info-display">
              {renderMultimedia()}
            </div>
          </> 
        ) : null}
      </div>

      {/* CHAT MINIMIZADO */}
<ChatMinimized 
  currentPdfUrl={currentTotem?.chatpdf_url} 
  totemName={currentTotem?.nombre_to}
/>
    </div>
  );
}

export default TotemsByInstitution;