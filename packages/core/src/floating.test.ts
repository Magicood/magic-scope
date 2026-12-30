import { describe, expect, it } from 'vitest';
import { computeFloatingPosition } from './floating';

describe('computeFloatingPosition 纯自研视口防溢出碰撞引擎', () => {
  const viewport = { width: 1024, height: 768 };

  it('空间充足时保持首选 bottom-start 定位', () => {
    const pos = computeFloatingPosition(
      { left: 100, top: 100, width: 120, height: 40 },
      { width: 260, height: 200 },
      viewport,
      { placement: 'bottom-start', offset: 8, padding: 8 },
    );
    expect(pos.side).toBe('bottom');
    expect(pos.flipped).toBe(false);
    expect(pos.x).toBe(100);
    expect(pos.y).toBe(148);
  });

  it('贴近页面底部时自动翻面到 top，避免向下溢出被裁切', () => {
    const pos = computeFloatingPosition(
      { left: 200, top: 680, width: 120, height: 40 },
      { width: 260, height: 240 },
      viewport,
      { placement: 'bottom-start', offset: 8, padding: 8 },
    );
    expect(pos.side).toBe('top');
    expect(pos.flipped).toBe(true);
    expect(pos.y).toBe(680 - 240 - 8);
  });

  it('贴近页面右边界时沿横轴自动平移收回视口安全边距内', () => {
    const pos = computeFloatingPosition(
      { left: 920, top: 100, width: 80, height: 36 },
      { width: 320, height: 180 },
      viewport,
      { placement: 'bottom-start', offset: 8, padding: 12 },
    );
    expect(pos.x + 320).toBeLessThanOrEqual(viewport.width - 12);
    expect(pos.x).toBe(1024 - 320 - 12);
  });

  it('超长浮层按剩余视口高度自动收敛 maxHeight 供内部滚动', () => {
    const pos = computeFloatingPosition(
      { left: 100, top: 380, width: 120, height: 40 },
      { width: 280, height: 600 },
      { width: 800, height: 700 },
      { placement: 'bottom-start', offset: 8, padding: 12 },
    );
    expect(pos.maxHeight).toBeLessThanOrEqual(360);
    expect(pos.maxHeight).toBeGreaterThanOrEqual(120);
  });
});
