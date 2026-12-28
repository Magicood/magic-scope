/**
 * 最小纯 DOM 平台胶水(CORE-MIGRATION §2.8:Dialog / Drawer / Popover / 指示条共用)。
 * 仅在浏览器环境执行,所有函数对 SSR / jsdom 安全降级。
 */

/** 引用计数的 body 滚动锁,多个 Dialog/Drawer 叠开时互不误解锁。 */
let bodyLockCount = 0;
let savedOverflow = '';

export function lockBodyScroll(): () => void {
  if (typeof document === 'undefined' || !document.body) {
    return () => {};
  }
  if (bodyLockCount === 0) {
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  bodyLockCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    bodyLockCount = Math.max(0, bodyLockCount - 1);
    if (bodyLockCount === 0 && document.body) {
      document.body.style.overflow = savedOverflow;
    }
  };
}

/** 同步原生 <dialog> 的 open 状态(支持 showModal 与无 showModal 环境的平滑降级)。 */
export function syncNativeDialog(dialog: HTMLDialogElement | null, open: boolean): void {
  if (!dialog) return;
  if (open) {
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') {
        try {
          dialog.showModal();
        } catch {
          dialog.setAttribute('open', '');
        }
      } else {
        dialog.setAttribute('open', '');
      }
    }
  } else if (dialog.open) {
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }
}

/** 安全切换原生 Popover API(兼顾不支持 Popover 的降级 data-open 属性)。 */
export function togglePopoverSafe(el: HTMLElement | null, open: boolean): void {
  if (!el) return;
  if (open) {
    el.setAttribute('data-open', '');
    if (typeof el.showPopover === 'function') {
      try {
        if (!el.matches(':popover-open')) el.showPopover();
      } catch {
        // jsdom / 已打开 / 未挂 DOM:安全降级依靠 data-open
      }
    }
  } else {
    el.removeAttribute('data-open');
    if (typeof el.hidePopover === 'function') {
      try {
        if (el.matches(':popover-open')) el.hidePopover();
      } catch {
        // 安全忽略
      }
    }
  }
}

/** 测量子元素相对定位容器的偏移与尺寸(Tabs / Segmented 滑块共用)。 */
export function measureIndicatorRect(
  el: HTMLElement | null,
  orientation: 'horizontal' | 'vertical' = 'horizontal',
): { pos: number; size: number; x: number; y: number; w: number; h: number } | null {
  if (!el) return null;
  const x = el.offsetLeft;
  const y = el.offsetTop;
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  return {
    pos: orientation === 'vertical' ? y : x,
    size: orientation === 'vertical' ? h : w,
    x,
    y,
    w,
    h,
  };
}
