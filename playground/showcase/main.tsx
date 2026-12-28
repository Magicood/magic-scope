import { presetThemes, registerProperties, registerThemes } from '@magic-scope/tokens';
import { registerAll } from '@magic-scope/wc';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../packages/wc/src/styles.css';
import { App } from './App';
import { applyInitialPrefs } from './core/themeState';
import './showcase.css';

// 注册全部 Web Components 自定义元素、预设主题与可补间 @property，按持久化偏好无闪烁落地。
registerAll();
registerThemes(presetThemes);
registerProperties();
applyInitialPrefs();
document.body.style.background = 'var(--ms-color-bg)';
document.body.style.minHeight = '100vh';
document.body.style.margin = '0';

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
