import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import SelectionScreen from './SelectionScreen';
import LoginPage from './LoginPage';
import TotemCategoria from './totem_categoria';
import TotemInstitucion from './totem_institucion';
import TotemRegion from './totem_region';
import './App.css';
import TotemSystem from "./TotemSystem";
import TotemsByInstitution from "./TotemsByInstitution";

const App = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = sessionStorage.getItem('totem_token');
    setIsAuthenticated(!!token);
    setLoading(false);
  }, []);

  const handleLoginSuccess = () => setIsAuthenticated(true);
  const handleLogout = () => {
    sessionStorage.removeItem('totem_token');
    setIsAuthenticated(false);
  };

  if (loading) return <p>Cargando...</p>;

  return (
    <Router>
      <Routes>
        <Route 
          path="/login" 
          element={!isAuthenticated ? <LoginPage onLoginSuccess={handleLoginSuccess} /> : <Navigate to="/selection" replace />} 
        />
        <Route 
          path="/selection" 
          element={isAuthenticated ? <SelectionScreen onLogout={handleLogout} /> : <Navigate to="/login" replace />} 
        />
        <Route 
          path="/categorias" 
          element={isAuthenticated ? <TotemCategoria /> : <Navigate to="/login" replace />} 
        />
        <Route 
          path="/institucion/:institutionId/totems" 
element={isAuthenticated ? <TotemInstitucion /> : <Navigate to="/login" replace />}        />
        <Route 
          path="/regiones" 
          element={isAuthenticated ?  <TotemRegion   />: <Navigate to="/login" replace />} 
        />
          <Route 
          path="/selection" 
          element={isAuthenticated ? <SelectionScreen onLogout={handleLogout} /> : <Navigate to="/login" />} 
        />

        {/* Ruta para ver tótems filtrados por institución */}
        <Route 
          path="/totems/:institutionId" 
          element={isAuthenticated ? <TotemsByInstitution /> : <Navigate to="/login" />} 
        />

        {/* Ruta para ver TODOS los tótems (sistema principal) */}
        <Route 
          path="/all-totems" 
          element={isAuthenticated ? <TotemSystem /> : <Navigate to="/login" />} 
        />
        <Route 
          path="*" 
          element={<Navigate to={isAuthenticated ? "/selection" : "/login"} replace />} 
        />
      </Routes>
    </Router>
  );
};

export default App;