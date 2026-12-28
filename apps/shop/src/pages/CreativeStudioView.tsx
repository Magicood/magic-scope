import { Alert, Badge, Button, Card, toast } from '@magic-scope/react';
import {
  BarcodeScanner,
  BrowserAiProbe,
  ImageTranscoder,
  OpfsDrive,
  WebAudioVisualizer,
} from '@magic-scope/react/browser';
import { ImageCropper } from '@magic-scope/react/scenarios';
import { useLuminaStore } from '../store/luminaStore';

/** 买家端「浏览器端侧创意工坊」：裁剪图案真实绑定至 Aurora 键帽并同步购物袋与商家履约单。 */
export function CreativeStudioView() {
  const store = useLuminaStore();

  return (
    <main className="lm-main">
      <header className="lm-section-head">
        <div>
          <Badge tone="accent" variant="soft">
            ✦ 100% 端侧零上传 · 裁剪图实时绑定购物袋
          </Badge>
          <h1 className="lm-section-title" style={{ marginBlockStart: '0.35rem' }}>
            浏览器创意定制工坊（Creative Studio）
          </h1>
          <p className="lm-muted">
            点击下方 ImageCropper「导出裁剪图」后，可一键绑定至{' '}
            <strong>Aurora OKLCH 渐变键帽</strong>{' '}
            并自动加入购物袋，下单后商家中台将实时识别定制单。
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

      <Alert variant="info" title="实时定制联动说明">
        所有图片裁剪、WebP 压图、音频波形合成与 OPFS
        草稿读写均在浏览器端完成；导出的定制预览图将直接出现在购物袋与结算单中。
      </Alert>

      <ImageCropper
        onExport={(dataUrl) => {
          store.setCustomArtUrl(dataUrl);
          toast.success('已生成端侧裁剪定制图！可点击下方按钮绑定至键帽并加购');
        }}
      />

      {store.customArtUrl ? (
        <Card variant="elevated">
          <div className="lm-custom-bind">
            <img
              src={store.customArtUrl}
              alt="自定义键帽裁剪预览"
              className="lm-custom-bind__img"
            />
            <div style={{ display: 'grid', gap: '0.4rem' }}>
              <Badge tone="success" variant="solid" size="sm">
                定制稿已就绪
              </Badge>
              <strong>Aurora OKLCH 渐变 PBT 键帽 · 个性 ESC 定制版</strong>
              <p className="lm-muted">
                点击右侧按钮将此裁剪图真实绑定到购物袋，并自动标记商家定制排产通道。
              </p>
            </div>
            <Button
              tone="primary"
              onClick={() => {
                if (!store.customArtUrl) return;
                store.attachCustomArtToKeycap(store.customArtUrl);
                toast.success('已绑定定制裁剪图并将 Aurora 键帽加入购物袋！');
                window.location.hash = '#/checkout';
              }}
            >
              绑定到键帽并去结算 →
            </Button>
          </div>
        </Card>
      ) : null}

      <div className="lm-balanced-2">
        <ImageTranscoder />
        <WebAudioVisualizer />
      </div>

      <div className="lm-balanced-2">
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
