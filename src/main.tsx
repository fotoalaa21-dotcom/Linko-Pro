import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MobileKeyboardBar } from './components/MobileKeyboardBar';
import { GlobalModalController } from './components/GlobalModalController';
import { FirebaseAuthProvider } from './firebase/authContext';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <a href="#main-content" className="skip-to-main">
      تخطي إلى المحتوى الرئيسي / Skip to main content
    </a>
    <ErrorBoundary>
      <FirebaseAuthProvider>
        <div id="main-content">
          <App />
        </div>
        <MobileKeyboardBar />
        <GlobalModalController />
      </FirebaseAuthProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
