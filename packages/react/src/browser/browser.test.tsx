// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  BarcodeScanner,
  DeviceTelemetry,
  GeolocationRadar,
  IdlePresenceDetector,
  WebAudioVisualizer,
  WebCryptoVault,
} from './BrowserAdvanced';
import { HardwareBridge, ImageTranscoder, OpfsDrive } from './BrowserBatch3';
import { BrowserAiProbe, PasskeyGuard, WebGpuBench } from './BrowserBatch4';
import {
  CapabilityMatrix,
  EyeDropper,
  FileSystemExplorer,
  NativeShareButton,
  PipWindow,
  ScreenRecorder,
  TabSyncBadge,
  VoiceInput,
  WakeLockSwitch,
} from './BrowserCapabilities';
import {
  HapticPad,
  KeyboardAvoidBar,
  MobileCameraCapture,
  MotionSensorCard,
  OrientationLockBar,
} from './BrowserMobile';

describe('React Browser Capabilities', () => {
  it('CapabilityMatrix 探测并展示全部现代 Web API 状态', () => {
    render(<CapabilityMatrix />);
    expect(screen.getByText('当前浏览器前沿 Web API 探测矩阵')).toBeInTheDocument();
    expect(screen.getByText('Document 画中画')).toBeInTheDocument();
    expect(screen.getByText('全屏吸色器')).toBeInTheDocument();
  });

  it('EyeDropper 渲染 OKLCH 转换并支持点击应用颜色回调', () => {
    const onApply = vi.fn();
    render(<EyeDropper defaultColor="#8B5CF6" onApplyColor={onApply} />);
    expect(screen.getByText('#8B5CF6')).toBeInTheDocument();
    expect(screen.getByText(/oklch\(/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '应用为实时主题主色' }));
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onApply.mock.calls[0]?.[0]?.hex).toBe('#8B5CF6');
  });

  it('PipWindow 在不支持原生 Document PiP 时自动降级为页内浮动窗口', async () => {
    render(
      <PipWindow title="测试小窗">
        <span>小窗实时内容</span>
      </PipWindow>,
    );
    expect(screen.getByText('小窗实时内容')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /小窗|画中画/ }));
    expect(await screen.findByText(/页内兜底/)).toBeInTheDocument();
  });

  it('ScreenRecorder / VoiceInput / FileSystemExplorer / 轻量能力按钮正常渲染', () => {
    render(
      <div>
        <ScreenRecorder />
        <VoiceInput defaultValue="测试听写文本" />
        <FileSystemExplorer />
        <WakeLockSwitch />
        <NativeShareButton title="magic-scope" />
        <TabSyncBadge />
      </div>,
    );
    expect(screen.getByText('浏览器原生录屏器')).toBeInTheDocument();
    expect(screen.getByDisplayValue('测试听写文本')).toBeInTheDocument();
    expect(screen.getByText('本地文件系统浏览器')).toBeInTheDocument();
    expect(screen.getByText(/屏幕常亮/)).toBeInTheDocument();
    expect(screen.getByText('系统级分享')).toBeInTheDocument();
    expect(screen.getByText(/跨标签页实时通道/)).toBeInTheDocument();
  });

  it('二期浏览器高级组件（AudioViz / Barcode / Telemetry / Geo / Idle / CryptoVault）正常渲染', () => {
    render(
      <div>
        <WebAudioVisualizer />
        <BarcodeScanner />
        <DeviceTelemetry />
        <GeolocationRadar />
        <IdlePresenceDetector thresholdSeconds={10} />
        <WebCryptoVault />
      </div>,
    );
    expect(screen.getByText('Web Audio 实时频谱与示波器')).toBeInTheDocument();
    expect(screen.getByText('原生二维码 / 条码识别器')).toBeInTheDocument();
    expect(screen.getByText('设备硬件与网络实时遥测')).toBeInTheDocument();
    expect(screen.getByText('高精度地理定位与球面测距')).toBeInTheDocument();
    expect(screen.getByText('用户活跃态与挂机检测守卫')).toBeInTheDocument();
    expect(screen.getByText(/Web Crypto 本地加密保险箱/)).toBeInTheDocument();
  });

  it('三期浏览器前沿组件（HardwareBridge / OpfsDrive / ImageTranscoder）正常渲染与交互', () => {
    render(
      <div>
        <HardwareBridge />
        <OpfsDrive />
        <ImageTranscoder />
      </div>,
    );
    expect(screen.getByText(/硬件外设协议桥接/)).toBeInTheDocument();
    expect(screen.getByText(/Web Bluetooth 低功耗蓝牙/)).toBeInTheDocument();
    expect(screen.getByText('OPFS 浏览器私有高性能磁盘')).toBeInTheDocument();
    expect(screen.getByText(/离屏图片转码与压缩引擎/)).toBeInTheDocument();
  });

  it('四期浏览器 AI 时代前沿组件（BrowserAiProbe / WebGpuBench / PasskeyGuard）正常渲染', () => {
    render(
      <div>
        <BrowserAiProbe />
        <WebGpuBench />
        <PasskeyGuard />
      </div>,
    );
    expect(screen.getByText(/浏览器端侧内置 AI/)).toBeInTheDocument();
    expect(screen.getByText(/WebGPU 显卡适配器探测/)).toBeInTheDocument();
    expect(screen.getByText(/WebAuthn \/ Passkeys/)).toBeInTheDocument();
  });

  it('五期手机浏览器专项组件（HapticPad / MotionSensorCard / KeyboardAvoidBar / MobileCameraCapture / OrientationLockBar）正常渲染与交互', () => {
    render(
      <div>
        <HapticPad />
        <MotionSensorCard />
        <KeyboardAvoidBar />
        <MobileCameraCapture />
        <OrientationLockBar />
      </div>,
    );
    expect(screen.getByText('Haptics 触觉震动反馈引擎')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /成功 Success/ }));
    expect(screen.getByText(/已触发「成功 Success」/)).toBeInTheDocument();

    expect(screen.getByText(/陀螺仪 3D 视差/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /模拟摇一摇/ }));
    expect(screen.getByText('摇一摇计数：1 次')).toBeInTheDocument();

    expect(screen.getByText(/VisualViewport 软键盘感知与底部避让/)).toBeInTheDocument();
    expect(screen.getByText(/移动相机工作台/)).toBeInTheDocument();
    expect(screen.getByText(/屏幕方向锁 & PWA 主屏应用角标/)).toBeInTheDocument();
  });
});
