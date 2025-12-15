import { useNavigate } from "react-router-dom";
// 👇 Tu mismo código…
const TotemSystem = () => {
  const navigate = useNavigate();

  const handleViewTotemsByInstitution = (institucionId) => {
    navigate(`/institucion/${institucionId}`);
  };

  return (
    <div className="container">
      {/* ...todo tu código... */}
      
      {!totemsLoading && !totemsError && currentTotem && (
        <>
          <div className="header-section" style={{ backgroundColor: currentTotem.color || '#3498db' }}>
            <div className="title-wrapper">
              <h1 className="title">{currentTotem.nombre_to}</h1>
              <p className="subtitle">{currentTotem.ubicacion}</p>

              {/* 🔥 ESTE ES EL NUEVO BOTÓN QUE ENVÍA A LA OTRA PANTALLA */}
              <button
                className="view-totems-btn"
                onClick={() =>
                  handleViewTotemsByInstitution(currentTotem.institucion?.id)
                }
              >
                🔍 Ver Totems de esta institución
              </button>
            </div>
          </div>

          {/* ... multimedia, etc. */}
        </>
      )}
    </div>
  );
};

export default TotemSystem;
