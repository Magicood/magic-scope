import { createSyntheticSampleImageBlob } from '@magic-scope/browser';
import {
  CROP_FILTER_CSS,
  type CropAspectPreset,
  type CropFilterPreset,
  type CropRect,
  clampCropRect,
  computeCropSourceRect,
  fitCropRectToAspect,
  rotateClockwise,
} from '@magic-scope/core';
import { useCallback, useEffect, useState } from 'react';

export interface ImageCropperProps {
  initialImageUrl?: string;
  onExport?: (dataUrl: string) => void;
}

const ASPECTS: ReadonlyArray<CropAspectPreset> = ['free', '1:1', '16:9', '4:3'];
const FILTERS: ReadonlyArray<{ id: CropFilterPreset; label: string }> = [
  { id: 'none', label: '原片' },
  { id: 'vivid', label: '鲜明' },
  { id: 'mono', label: '黑白' },
  { id: 'warm', label: '暖调' },
  { id: 'cool', label: '冷调' },
];

/** 纯自研 Canvas 图像裁剪 / 旋转 / 翻转 / 滤镜与导出工作台。 */
export function ImageCropper({ initialImageUrl, onExport }: ImageCropperProps) {
  const [srcUrl, setSrcUrl] = useState<string>(initialImageUrl ?? '');
  const [imgDim, setImgDim] = useState({ width: 1200, height: 720 });
  const [aspect, setAspect] = useState<CropAspectPreset>('16:9');
  const [rect, setRect] = useState<CropRect>({ x: 0.12, y: 0.12, width: 0.76, height: 0.72 });
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [filter, setFilter] = useState<CropFilterPreset>('none');
  const [exportedUrl, setExportedUrl] = useState<string>('');

  const loadSample = useCallback(async () => {
    try {
      const blob = await createSyntheticSampleImageBlob(1200, 720);
      const url = URL.createObjectURL(blob);
      setSrcUrl((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
      setImgDim({ width: 1200, height: 720 });
    } catch {
      // jsdom 环境无真实 canvas 编码能力，安全跳过
    }
  }, []);

  useEffect(() => {
    if (!initialImageUrl) {
      void loadSample();
    }
  }, [initialImageUrl, loadSample]);

  const applyAspect = (next: CropAspectPreset) => {
    setAspect(next);
    setRect(fitCropRectToAspect(next, imgDim.width, imgDim.height));
  };

  const handleExport = () => {
    if (!srcUrl) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const natW = img.naturalWidth || imgDim.width;
      const natH = img.naturalHeight || imgDim.height;
      const { sx, sy, sw, sh } = computeCropSourceRect(rect, natW, natH);
      const swapped = rotation === 90 || rotation === 270;
      const canvas = document.createElement('canvas');
      canvas.width = swapped ? sh : sw;
      canvas.height = swapped ? sw : sh;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.filter = CROP_FILTER_CSS[filter];
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      ctx.drawImage(img, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
      const dataUrl = canvas.toDataURL('image/png');
      setExportedUrl(dataUrl);
      onExport?.(dataUrl);
    };
    img.src = srcUrl;
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setSrcUrl((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return url;
    });
  };

  const transformCss = `rotate(${rotation}deg) scale(${flipH ? -1 : 1}, ${flipV ? -1 : 1})`;

  return (
    <section className="ms-cropper">
      <div className="ms-cropper__toolbar">
        <div className="ms-cropper__group">
          {ASPECTS.map((a) => (
            <button
              key={a}
              type="button"
              className="ms-cropper__btn"
              data-active={aspect === a ? '' : undefined}
              onClick={() => applyAspect(a)}
            >
              比例 {a}
            </button>
          ))}
        </div>
        <div className="ms-cropper__group">
          <button
            type="button"
            className="ms-cropper__btn"
            onClick={() => setRotation((r) => rotateClockwise(r))}
          >
            旋转 90° ({rotation}°)
          </button>
          <button
            type="button"
            className="ms-cropper__btn"
            data-active={flipH ? '' : undefined}
            onClick={() => setFlipH((v) => !v)}
          >
            水平翻转
          </button>
          <button
            type="button"
            className="ms-cropper__btn"
            data-active={flipV ? '' : undefined}
            onClick={() => setFlipV((v) => !v)}
          >
            垂直翻转
          </button>
          <label className="ms-cropper__btn">
            替换图片
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </label>
          <button
            type="button"
            className="ms-cropper__btn ms-cropper__btn--primary"
            onClick={handleExport}
          >
            生成裁剪成片
          </button>
        </div>
      </div>

      <div className="ms-cropper__workspace">
        <div className="ms-cropper__stage">
          {srcUrl && (
            <img
              className="ms-cropper__source-img"
              src={srcUrl}
              alt="待裁剪源图"
              style={{ filter: CROP_FILTER_CSS[filter], transform: transformCss }}
              onLoad={(e) => {
                const el = e.currentTarget;
                if (el.naturalWidth > 0 && el.naturalHeight > 0) {
                  setImgDim({ width: el.naturalWidth, height: el.naturalHeight });
                }
              }}
            />
          )}
          <div
            className="ms-cropper__box"
            style={{
              insetInlineStart: `${rect.x * 100}%`,
              insetBlockStart: `${rect.y * 100}%`,
              inlineSize: `${rect.width * 100}%`,
              blockSize: `${rect.height * 100}%`,
            }}
          />
        </div>

        <div className="ms-cropper__side">
          <div className="ms-cropper__group">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className="ms-cropper__btn"
                data-active={filter === f.id ? '' : undefined}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <label className="ms-cropper__slider-row">
            <span>水平偏移 ({Math.round(rect.x * 100)}%)</span>
            <input
              type="range"
              className="ms-cropper__range"
              min={0}
              max={0.7}
              step={0.02}
              value={rect.x}
              onChange={(e) => setRect((r) => clampCropRect({ ...r, x: Number(e.target.value) }))}
            />
          </label>
          <label className="ms-cropper__slider-row">
            <span>垂直偏移 ({Math.round(rect.y * 100)}%)</span>
            <input
              type="range"
              className="ms-cropper__range"
              min={0}
              max={0.7}
              step={0.02}
              value={rect.y}
              onChange={(e) => setRect((r) => clampCropRect({ ...r, y: Number(e.target.value) }))}
            />
          </label>
          <label className="ms-cropper__slider-row">
            <span>裁切宽度 ({Math.round(rect.width * 100)}%)</span>
            <input
              type="range"
              className="ms-cropper__range"
              min={0.2}
              max={1}
              step={0.02}
              value={rect.width}
              onChange={(e) =>
                setRect((r) => clampCropRect({ ...r, width: Number(e.target.value) }))
              }
            />
          </label>

          {exportedUrl ? (
            <>
              <img className="ms-cropper__result" src={exportedUrl} alt="裁剪导出结果" />
              <a className="ms-cropper__btn" href={exportedUrl} download="aurora-cropped.png">
                下载裁剪 PNG
              </a>
            </>
          ) : (
            <p className="ms-browser-sub">调节选区与滤镜后，点击「生成裁剪成片」查看实时导出图。</p>
          )}
        </div>
      </div>
    </section>
  );
}
