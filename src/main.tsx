import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

if (new URLSearchParams(location.search).get('lesson') === 'wheat') {
  location.replace('./index.html#wheat');
} else ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary fallbackTitle="数字农田页面渲染异常">
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
