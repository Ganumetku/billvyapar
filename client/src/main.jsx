import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { captureStaticPrerenderTable } from './utils/staticPrerenderCache';
import './index.css';

// Capture pre-rendered static HSN/SAC tables before React createRoot mounts so
// chapter/directory pages preserve static HTML without client JSON re-fetch or hydration JSON.
captureStaticPrerenderTable();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
