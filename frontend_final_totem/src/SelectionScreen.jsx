import React, { useEffect, useState } from "react";
import { Building2, LogOut, Loader2, Eye } from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./SelectionScreen.css";

const SelectionScreen = ({ onLogout }) => {
  const [instituciones, setInstituciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchInstituciones = async () => {
    try {
      const res = await fetch("https://totem-admin.onrender.com/api/instituciones");
      const data = await res.json();
      if (data.success) {
        setInstituciones(data.data);
      }
    } catch (error) {
      console.error("Error al obtener instituciones:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInstituciones();
  }, []);

  const handleViewTotems = (id) => {
    console.log(`🔍 Navegando a tótems de institución ID: ${id}`);
  navigate(`/totems/${id}`);


  };

  return (
    <div className="selection-page">
      <div className="selection-overlay"></div>

      <div className="selection-header">
        <div className="header-left">
          <div className="header-icon">
            <Building2 size={24} />
          </div>
          <h2 className="header-title">Totem Admin</h2>
        </div>

        <button onClick={onLogout} className="btn-logout-header">
          <LogOut size={18} />
          <span>Cerrar Sesión</span>
        </button>
      </div>

      <div className="selection-container">
        <div className="selection-content">
          <div className="welcome-section">
            <h1 className="welcome-title">Instituciones</h1>
            <p className="welcome-subtitle">Selecciona una institución para visualizar sus tótems</p>
          </div>

          {loading ? (
            <div className="loading-container">
              <Loader2 className="animate-spin" size={40} />
              <p>Cargando instituciones...</p>
            </div>
          ) : (
            <div className="instituciones-grid">
              {instituciones.map((inst) => (
                <div key={inst.id} className="institucion-card">
                  <div className="institucion-icon">
                    <Building2 size={32} />
                  </div>
                  <h3 className="institucion-title">{inst.nombre}</h3>
                  <p className="institucion-description">{inst.descripcion}</p>
                  
                  <button
                    className="btn-view"
                    onClick={() => handleViewTotems(inst.id)}
                  >
                    <Eye size={16} />
                    Ver Tótems
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="selection-footer">
            <p>Sesión iniciada correctamente • {new Date().toLocaleDateString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SelectionScreen;