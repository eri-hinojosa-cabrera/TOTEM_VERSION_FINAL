import React, { useState, useEffect } from "react";

const TotemImageCarousel = ({ slides = [] }) => {
  const [index, setIndex] = useState(0);

  // Cambiar imagen automáticamente cada 10 segundos (10000 ms)
  useEffect(() => {
    if (!slides || slides.length === 0) return;

    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 10000);

    return () => clearInterval(interval);
  }, [slides]);

  if (!slides || slides.length === 0) {
    return (
      <div style={{ padding: "20px", textAlign: "center" }}>
        <p style={{ color: "#666" }}>No hay imágenes disponibles</p>
      </div>
    );
  }

  const current = slides[index];

  return (
    <div
      style={{
        width: "100%",
        borderRadius: "12px",
        overflow: "hidden",
        position: "relative",
        background: "#000",
      }}
    >
      {/* IMAGEN */}
      {current.tipo === "imagen" && (
        <img
          src={current.url}
          alt={current.titulo || "Imagen"}
          style={{
            width: "100%",
            height: "420px",
            objectFit: "cover",
            transition: "opacity 0.5s",
          }}
        />
      )}

      {/* VIDEO (si lo necesitas) */}
      {current.tipo === "video" && (
        <video
          src={current.url}
          autoPlay
          muted
          loop
          style={{
            width: "100%",
            height: "420px",
            objectFit: "cover",
          }}
        />
      )}

      {/* DESCRIPCIÓN */}
      {(current.titulo || current.descripcion) && (
        <div
          style={{
            position: "absolute",
            bottom: 0,
            width: "100%",
            padding: "20px",
            background:
              "linear-gradient(to top, rgba(0,0,0,0.8), rgba(0,0,0,0))",
            color: "white",
          }}
        >
          {current.titulo && (
            <h3 style={{ margin: 0, fontSize: "20px" }}>{current.titulo}</h3>
          )}
          {current.descripcion && (
            <p style={{ marginTop: "5px", opacity: 0.85 }}>
              {current.descripcion}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default TotemImageCarousel;
