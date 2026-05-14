import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import WebsiteManagement from './pages/WebsiteManagement';
import ApplicationManagement from './pages/ApplicationManagement';
import AutomationQueue from './pages/AutomationQueue';
import CaptchaSolving from './pages/CaptchaSolving';
import LogsViewer from './pages/LogsViewer';
import SettingsPage from './pages/SettingsPage';
import Navbar from './components/Navbar';
import ErrorBoundary from './components/ErrorBoundary';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));

  const handleLogin = (newToken) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
  };

  return (
    <ErrorBoundary>
      <Router>
        <div className="min-h-screen text-slate-100">
          {token && <Navbar onLogout={handleLogout} />}
          <div className="container mx-auto px-4 py-8">
            <Routes>
              <Route 
                path="/login" 
                element={!token ? <LoginPage onLogin={handleLogin} /> : <Navigate to="/" />} 
              />
              <Route 
                path="/" 
                element={token ? <Dashboard /> : <Navigate to="/login" />} 
              />
              <Route 
                path="/websites" 
                element={token ? <WebsiteManagement /> : <Navigate to="/login" />} 
              />
              <Route 
                path="/applications" 
                element={token ? <ApplicationManagement /> : <Navigate to="/login" />} 
              />
              <Route 
                path="/queue" 
                element={token ? <AutomationQueue /> : <Navigate to="/login" />} 
              />
              <Route 
                path="/captcha" 
                element={token ? <CaptchaSolving /> : <Navigate to="/login" />} 
              />
              <Route 
                path="/logs" 
                element={token ? <LogsViewer /> : <Navigate to="/login" />} 
              />
              <Route 
                path="/settings" 
                element={token ? <SettingsPage /> : <Navigate to="/login" />} 
              />
            </Routes>
          </div>
        </div>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
