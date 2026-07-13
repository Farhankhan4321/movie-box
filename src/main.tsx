// Intercept and silence third-party script errors (such as cross-origin ad scripts blocked by sandbox/ad-blockers)
window.addEventListener('error', (event) => {
  const isScriptError = event.message === 'Script error.' || !event.message;
  const isThirdParty = event.filename && !event.filename.includes(window.location.host);
  if (isScriptError || isThirdParty) {
    event.preventDefault();
    event.stopPropagation();
  }
}, true);

window.addEventListener('unhandledrejection', (event) => {
  event.preventDefault();
  event.stopPropagation();
}, true);

const originalOnError = window.onerror;
window.onerror = function (message, source, lineno, colno, error) {
  if (message === 'Script error.' || (source && !source.includes(window.location.host))) {
    return true; // suppresses the error
  }
  if (originalOnError) {
    return originalOnError.apply(this, arguments as any);
  }
  return false;
};

import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

