import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        gutter={12}
        containerStyle={{ margin: 20 }}
        toastOptions={{
          duration: 3600,
          style: {
            background: '#FFFFFF',
            color: '#252724',
            border: '1px solid #DDD8CD',
            borderRadius: '10px',
            boxShadow: '0 8px 24px rgba(37, 39, 36, 0.10)',
            fontFamily: 'Manrope, system-ui, sans-serif',
            fontSize: '13px',
            fontWeight: 600,
            padding: '12px 16px',
          },
          success: { iconTheme: { primary: '#3F5B44', secondary: '#FFFFFF' } },
          error: { iconTheme: { primary: '#9B4F3D', secondary: '#FFFFFF' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);
