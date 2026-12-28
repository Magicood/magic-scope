import { applyTheme, registerProperties, registerThemes } from '@magic-scope/tokens';
import { presetThemes, solarLight } from '@magic-scope/tokens/themes';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@magic-scope/react/styles.css';
import { App } from './App';
import './styles/lumina.css';

registerThemes(presetThemes);
registerProperties();
applyTheme(solarLight);

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
