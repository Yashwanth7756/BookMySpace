import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#FFFFFF',
            color: '#1B1A1E',
            border: '1px solid #E6DDD0',
            boxShadow: '0 8px 24px rgba(27, 26, 30, 0.1)',
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#0F7B53', secondary: '#FFFFFF' } },
          error: { iconTheme: { primary: '#8B1E2D', secondary: '#FFFFFF' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);
