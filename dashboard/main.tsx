import React from 'react';
import ReactDOM from 'react-dom/client';
import AccountDashboardApp from './App';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { MobileKeyboardBar } from '../src/components/MobileKeyboardBar';
import { GlobalModalController } from '../src/components/GlobalModalController';
import { FirebaseAuthProvider } from '../src/firebase/authContext';
import './style.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <a href="#main-content" className="skip-to-main">
      تخطي إلى المحتوى الرئيسي / Skip to main content
    </a>
    <ErrorBoundary>
      <FirebaseAuthProvider>
        <div id="main-content">
          <AccountDashboardApp />
        </div>
        <MobileKeyboardBar />
        <GlobalModalController />
      </FirebaseAuthProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
