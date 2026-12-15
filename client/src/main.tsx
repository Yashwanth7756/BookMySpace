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
            color: '#0A0A0A',
            border: '1px solid #E4E4E7',
            fontFamily: '"Manrope", system-ui, sans-serif',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#15803D', secondary: '#FFFFFF' } },
          error: { iconTheme: { primary: '#B91C1C', secondary: '#FFFFFF' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);
