import { Alert, Badge, Button, toast } from '@magic-scope/react';
import {
  BarcodeScanner,
  BrowserAiProbe,
  ImageTranscoder,
  OpfsDrive,
  WebAudioVisualizer,
} from '@magic-scope/react/browser';
import { ImageCropper } from '@magic-scope/react/scenarios';

/** 买家端「浏览器端侧创意工坊」：裁剪键帽图案 + 离屏转 WebP + 合成器实时音频试听 + OPFS 本地草稿盘 + 扫码验真。 */
export function CreativeStudioView() {
  return (
    <main className="lm-main">
      <header className="lm-section-head">
        <div>
          <Badge tone="accent" variant="soft">
            ✦ 100% 端侧零上传 · 隐私安全
          </Badge>
          <h1 className="lm-section-title" style={{ marginBlockStart: '0.35rem' }}>
            浏览器创意定制工坊（Creative Studio）
          </h1>
          <p className="lm-muted">
            下单前在浏览器中完成个性键帽图案裁剪、OffscreenCanvas 离屏转 WebP 压缩、Prism-8
            合成器音色试听、OPFS 本地草稿持久化与商品防伪扫码验真。
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            window.location.hash = '#/';
          }}
        >
          ← 返回商品目录
        </Button>
      </header>

      <Alert variant="info" title="端侧处理无需上传原图到服务器">
        所有图片裁剪、WebP 压图、音频波形合成与 OPFS
        草稿读写均在你的设备本地完成，刷新页面草稿不丢失。
      </Alert>

      <ImageCropper />

      <div className="lm-split-2">
        <ImageTranscoder />
        <WebAudioVisualizer />
      </div>

      <div className="lm-split-2">
        <OpfsDrive />
        <BarcodeScanner
          onDetect={(items) => {
            const first = items[0]?.rawValue;
            if (first) toast.success(`已识别商品溯源/优惠码：${first}`);
          }}
        />
      </div>

      <BrowserAiProbe />
    </main>
  );
}
