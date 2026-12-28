import { isDocumentPipSupported } from './capabilities';

export interface PipWindowOptions {
  width?: number | undefined;
  height?: number | undefined;
  disallowReturnToOpener?: boolean | undefined;
  /** 是否自动将宿主页样式表与主题变量同步到画中画窗口（默认 true）。 */
  copyStyles?: boolean | undefined;
  onClose?: (() => void) | undefined;
}

export interface PipSession {
  readonly mode: 'native' | 'fallback';
  readonly pipWindow: Window | null;
  readonly mountNode: HTMLElement | null;
  close(): void;
}

interface DocumentPiPApi {
  requestWindow(options?: {
    width?: number;
    height?: number;
    disallowReturnToOpener?: boolean;
  }): Promise<Window>;
  readonly window?: Window | null;
}

/** 将当前页面全部样式表与 <html> data-ms-* / CSS 变量同步克隆到 Document PiP 窗口。 */
export function syncStylesToWindow(targetWin: Window): void {
  const srcHtml = document.documentElement;
  const dstHtml = targetWin.document.documentElement;

  for (const attr of Array.from(srcHtml.attributes)) {
    dstHtml.setAttribute(attr.name, attr.value);
  }
  dstHtml.style.cssText = srcHtml.style.cssText;

  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = Array.from(sheet.cssRules)
        .map((r) => r.cssText)
        .join('\n');
      const style = targetWin.document.createElement('style');
      style.textContent = rules;
      targetWin.document.head.appendChild(style);
    } catch {
      if (sheet.href) {
        const link = targetWin.document.createElement('link');
        link.rel = 'stylesheet';
        link.href = sheet.href;
        targetWin.document.head.appendChild(link);
      }
    }
  }

  targetWin.document.body.style.margin = '0';
  targetWin.document.body.style.background = 'var(--ms-color-bg)';
  targetWin.document.body.style.color = 'var(--ms-color-fg)';
  targetWin.document.body.style.fontFamily = 'var(--ms-font-sans)';
}

/**
 * 打开系统级置顶 Document Picture-in-Picture 窗口。
 * 若浏览器不支持 Document PiP，返回 `mode: 'fallback'`，由 UI 组件无缝切换为页内可拖拽悬浮窗。
 */
export async function openPipSession(options: PipWindowOptions = {}): Promise<PipSession> {
  if (!isDocumentPipSupported()) {
    return {
      mode: 'fallback',
      pipWindow: null,
      mountNode: null,
      close() {
        options.onClose?.();
      },
    };
  }

  const api = (window as unknown as { documentPictureInPicture: DocumentPiPApi })
    .documentPictureInPicture;
  const pipWindow = await api.requestWindow({
    width: options.width ?? 360,
    height: options.height ?? 260,
    ...(options.disallowReturnToOpener !== undefined
      ? { disallowReturnToOpener: options.disallowReturnToOpener }
      : {}),
  });

  if (options.copyStyles !== false) {
    syncStylesToWindow(pipWindow);
  }

  const mountNode = pipWindow.document.createElement('div');
  mountNode.className = 'ms-pip-window__host';
  pipWindow.document.body.appendChild(mountNode);

  let closed = false;
  const handleClose = () => {
    if (closed) return;
    closed = true;
    options.onClose?.();
  };
  pipWindow.addEventListener('pagehide', handleClose, { once: true });

  return {
    mode: 'native',
    pipWindow,
    mountNode,
    close() {
      if (!pipWindow.closed) pipWindow.close();
      handleClose();
    },
  };
}
