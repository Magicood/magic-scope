import {
  BUILTIN_ICONS,
  createIconSprite,
  ICON_CATEGORIES,
  type IconCategory,
  type IconDefinition,
  type IconTone,
  type IconVariant,
  renderIconSvg,
  searchIcons,
  toIconComponentName,
} from '@magic-scope/icons';
import {
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  MsIcon,
  SearchIcon,
  SparklesIcon,
} from '@magic-scope/icons/react';
import { MsIcon as VueMsIcon } from '@magic-scope/icons/vue';
import { Button, Input, Select, Slider, Switch, toast } from '@magic-scope/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createApp, h } from 'vue';
import { useShowcaseTranslator } from '../core/localeCatalog';
import { useThemePrefs } from '../core/themeState';
import { CodeBlock } from '../ui/CodeBlock';

function VueIconLive({
  name,
  size,
  variant,
  strokeWidth,
  tone,
  spin,
}: {
  name: string;
  size: number;
  variant: IconVariant;
  strokeWidth: number;
  tone: IconTone;
  spin: boolean;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const app = createApp({
      render: () =>
        h(VueMsIcon, {
          name,
          size,
          variant,
          strokeWidth,
          tone,
          spin,
        }),
    });
    app.mount(el);
    return () => {
      app.unmount();
      el.innerHTML = '';
    };
  }, [name, size, variant, strokeWidth, tone, spin]);
  return <div ref={hostRef} className="sc-icon-tri-slot" />;
}

function WcIconLive({
  name,
  size,
  variant,
  strokeWidth,
  tone,
  spin,
}: {
  name: string;
  size: number;
  variant: IconVariant;
  strokeWidth: number;
  tone: IconTone;
  spin: boolean;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const node = document.createElement('ms-icon');
    node.setAttribute('name', name);
    node.setAttribute('size', String(size));
    node.setAttribute('variant', variant);
    node.setAttribute('stroke-width', String(strokeWidth));
    node.setAttribute('tone', tone);
    if (spin) node.setAttribute('spin', '');
    el.replaceChildren(node);
    return () => {
      el.innerHTML = '';
    };
  }, [name, size, variant, strokeWidth, tone, spin]);
  return <div ref={hostRef} className="sc-icon-tri-slot" />;
}

const VARIANT_OPTIONS = [
  { value: 'outline', label: 'outline · 极光线条' },
  { value: 'duotone', label: 'duotone · 双色通透' },
  { value: 'solid', label: 'solid · 实心强调' },
];

const TONE_OPTIONS = [
  { value: 'inherit', label: 'inherit · 跟随文字' },
  { value: 'primary', label: 'primary · 品牌主色' },
  { value: 'accent', label: 'accent · 强调辅色' },
  { value: 'success', label: 'success · 成功绿' },
  { value: 'warning', label: 'warning · 警示琥珀' },
  { value: 'danger', label: 'danger · 危险红' },
  { value: 'info', label: 'info · 信息蓝' },
];

/** `@magic-scope/icons` 纯自研多框架极光几何图标库画廊与在线定制台。 */
export function IconStudio() {
  const prefs = useThemePrefs();
  const tr = useShowcaseTranslator(prefs.locale);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<IconCategory | 'all'>('all');
  const [variant, setVariant] = useState<IconVariant>('duotone');
  const [tone, setTone] = useState<IconTone>('primary');
  const [size, setSize] = useState(24);
  const [strokeWidth, setStrokeWidth] = useState(1.75);
  const [showGrid, setShowGrid] = useState(true);
  const [spin, setSpin] = useState(false);
  const [selectedName, setSelectedName] = useState<string>('sparkles');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const filtered = useMemo(() => searchIcons(query, category), [query, category]);
  const selected: IconDefinition = useMemo(
    () => BUILTIN_ICONS.find((i) => i.name === selectedName) ?? filtered[0] ?? BUILTIN_ICONS[0],
    [filtered, selectedName],
  );

  const componentName = toIconComponentName(selected.name);
  const rawSvg = useMemo(
    () => renderIconSvg(selected.name, { size, variant, strokeWidth, tone, spin }),
    [selected.name, size, variant, strokeWidth, tone, spin],
  );

  const copyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(`已复制 ${label}`);
      setTimeout(() => setCopiedKey(null), 1400);
    } catch {
      toast.info('当前环境禁止自动写入剪贴板，请直接从下方代码块复制');
    }
  };

  const downloadSvg = () => {
    const blob = new Blob([rawSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ms-icon-${selected.name}-${variant}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`已下载 ms-icon-${selected.name}-${variant}.svg`);
  };

  const codeSources = useMemo(() => {
    const attrsReact = [
      `name="${selected.name}"`,
      size !== 20 ? `size={${size}}` : '',
      variant !== 'outline' ? `variant="${variant}"` : '',
      strokeWidth !== 1.75 ? `strokeWidth={${strokeWidth}}` : '',
      tone !== 'inherit' ? `tone="${tone}"` : '',
      spin ? 'spin' : '',
    ]
      .filter(Boolean)
      .join(' ');

    const attrsVue = [
      `name="${selected.name}"`,
      size !== 20 ? `:size="${size}"` : '',
      variant !== 'outline' ? `variant="${variant}"` : '',
      strokeWidth !== 1.75 ? `:stroke-width="${strokeWidth}"` : '',
      tone !== 'inherit' ? `tone="${tone}"` : '',
      spin ? 'spin' : '',
    ]
      .filter(Boolean)
      .join(' ');

    const attrsWc = [
      `name="${selected.name}"`,
      size !== 20 ? `size="${size}"` : '',
      variant !== 'outline' ? `variant="${variant}"` : '',
      strokeWidth !== 1.75 ? `stroke-width="${strokeWidth}"` : '',
      tone !== 'inherit' ? `tone="${tone}"` : '',
      spin ? 'spin' : '',
    ]
      .filter(Boolean)
      .join(' ');

    const spritePreview = createIconSprite([selected.name], 'ms-icon-', variant);

    return {
      react: `import { MsIcon, IconProvider } from '@magic-scope/icons/react';

// 1. 通用名称寻址（支持全部 128 枚内置 + 自定义注册图标）
<MsIcon ${attrsReact} />

// 2. 子树统一设定默认线宽 / 风格（如品牌 duotone 风格）
<IconProvider size={${size}} variant="${variant}" strokeWidth={${strokeWidth}}>
  <MsIcon name="${selected.name}" tone="${tone}" />
</IconProvider>`,
      vue: `<script setup lang="ts">
import { MsIcon } from '@magic-scope/icons/vue';
</script>

<template>
  <MsIcon ${attrsVue} />
</template>`,
      wc: `<script type="module">
  import { registerIconElement } from '@magic-scope/icons/wc';
  registerIconElement();
</script>

<ms-icon ${attrsWc}></ms-icon>`,
      headless: `import { createIconSprite, registerIcons, renderIconSvg } from '@magic-scope/icons';

// 1. SSR / 邮件模板直接输出纯 SVG 字符串
const svg = renderIconSvg('${selected.name}', {
  size: ${size},
  variant: '${variant}',
  strokeWidth: ${strokeWidth},
  tone: '${tone}',
});

// 2. 编译内联 SVG <symbol> 雪碧图（${spritePreview.length} bytes）
const sprite = createIconSprite(['${selected.name}'], 'ms-icon-', '${variant}');

// 3. 本地业务白标自定义图标注册（注册后 React/Vue/WC 直接 name="brand-custom" 可用）
registerIcons([
  {
    name: 'brand-custom',
    label: '企业自定义标',
    category: 'enterprise',
    keywords: ['brand', 'logo'],
    nodes: [{ tag: 'circle', attrs: { cx: 12, cy: 12, r: 8 }, fillable: true }],
  },
]);`,
    };
  }, [selected.name, size, variant, strokeWidth, tone, spin]);

  const catCounts = useMemo(() => {
    const map: Record<string, number> = { all: BUILTIN_ICONS.length };
    for (const ic of BUILTIN_ICONS) {
      map[ic.category] = (map[ic.category] ?? 0) + 1;
    }
    return map;
  }, []);

  return (
    <article className="sc-view sc-lab">
      <header className="sc-studio-hero">
        <div className="sc-studio-hero__badge">
          <SparklesIcon size={14} variant="duotone" tone="primary" />
          @magic-scope/icons · 128 枚 100% 纯自研极光几何图标体系
        </div>
        <h1 className="sc-studio-hero__title">
          零外部图标包依赖，
          <span className="sc-studio-hero__accent">24×24 光学网格三风格多端直出</span>
        </h1>
        <p className="sc-studio-hero__desc">
          全部 128 枚图标逐一在 24×24 光学网格手工绘制，原生支持 <code>outline</code>（极光线条）、
          <code>duotone</code>（双色通透底）与 <code>solid</code>
          （实心强调）三种风格，一套定义同时驱动 React、Vue 3、Web Components、SSR 纯 SVG 与 SVG
          Sprite，并开放 <code>registerIcons()</code> 方便团队接入自有品牌图标。
        </p>

        <div className="sc-icons-toolbar">
          <div className="sc-icons-toolbar__search">
            <Input
              size="sm"
              clearable
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery('')}
              placeholder={tr('搜索中英文图标名或关键词（如：安全、审批、sparkles、chart）…')}
              aria-label={tr('搜索自研图标')}
              prefix={<SearchIcon size={15} />}
            />
          </div>

          <div className="sc-icons-toolbar__ctl">
            <span className="sc-ctl__label">{tr('风格 Variant')}</span>
            <Select
              size="sm"
              aria-label={tr('图标风格')}
              value={variant}
              options={VARIANT_OPTIONS.map((o) => ({ value: o.value, label: tr(o.label) }))}
              onChange={(v) => setVariant(String(v) as IconVariant)}
            />
          </div>

          <div className="sc-icons-toolbar__ctl">
            <span className="sc-ctl__label">{tr('色调 Tone')}</span>
            <Select
              size="sm"
              aria-label={tr('图标色调')}
              value={tone}
              options={TONE_OPTIONS.map((o) => ({ value: o.value, label: tr(o.label) }))}
              onChange={(v) => setTone(String(v) as IconTone)}
            />
          </div>

          <div className="sc-icons-toolbar__ctl">
            <span className="sc-ctl__label">
              {tr('尺寸')} {size}px
            </span>
            <Slider
              size="sm"
              aria-label={tr('图标尺寸')}
              min={16}
              max={48}
              step={2}
              value={size}
              onValueChange={setSize}
            />
          </div>

          <div className="sc-icons-toolbar__ctl">
            <span className="sc-ctl__label">
              {tr('线宽')} {strokeWidth}px
            </span>
            <Slider
              size="sm"
              aria-label="描边线宽"
              min={1.25}
              max={2.5}
              step={0.25}
              value={strokeWidth}
              onValueChange={setStrokeWidth}
            />
          </div>

          <div className="sc-icons-toolbar__switches">
            <Switch size="sm" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)}>
              24×24 光学网格
            </Switch>
            <Switch size="sm" checked={spin} onChange={(e) => setSpin(e.target.checked)}>
              持续旋转
            </Switch>
          </div>
        </div>

        <div className="sc-icons-cats" role="tablist" aria-label="图标分类筛选">
          <button
            type="button"
            role="tab"
            aria-selected={category === 'all'}
            className="sc-mode-btn"
            data-active={category === 'all' ? '' : undefined}
            onClick={() => setCategory('all')}
          >
            全部 ({catCounts.all})
          </button>
          {ICON_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={category === cat.id}
              className="sc-mode-btn"
              data-active={category === cat.id ? '' : undefined}
              onClick={() => setCategory(cat.id)}
            >
              {cat.label} ({catCounts[cat.id] ?? 0})
            </button>
          ))}
        </div>
      </header>

      {/* 选中图标实时检查器 + React / Vue 3 / Web Components 同屏验证 + 多端复制 */}
      <section className="sc-icon-inspector" aria-label="当前图标实时检查与代码导出">
        <div className="sc-icon-inspector__preview">
          <div className="sc-icon-stage" data-grid={showGrid ? '' : undefined}>
            <MsIcon
              name={selected.name}
              size={84}
              variant={variant}
              strokeWidth={strokeWidth}
              tone={tone}
              spin={spin}
              label={selected.label}
            />
          </div>

          <div className="sc-icon-inspector__info">
            <div className="sc-icon-inspector__title-row">
              <strong>{selected.label}</strong>
              <code>{selected.name}</code>
              <span className="sc-guide__pill">{componentName}</span>
            </div>
            <p className="ms-browser-sub">关键词：{selected.keywords.join(' · ')}</p>

            <div className="sc-icon-tri-proof">
              <div className="sc-icon-tri-card">
                <span>React</span>
                <div className="sc-icon-tri-slot">
                  <MsIcon
                    name={selected.name}
                    size={Math.min(36, size)}
                    variant={variant}
                    strokeWidth={strokeWidth}
                    tone={tone}
                    spin={spin}
                  />
                </div>
              </div>
              <div className="sc-icon-tri-card">
                <span>Vue 3</span>
                <VueIconLive
                  name={selected.name}
                  size={Math.min(36, size)}
                  variant={variant}
                  strokeWidth={strokeWidth}
                  tone={tone}
                  spin={spin}
                />
              </div>
              <div className="sc-icon-tri-card">
                <span>Web Components</span>
                <WcIconLive
                  name={selected.name}
                  size={Math.min(36, size)}
                  variant={variant}
                  strokeWidth={strokeWidth}
                  tone={tone}
                  spin={spin}
                />
              </div>
            </div>

            <div className="sc-icon-inspector__actions">
              <Button
                size="sm"
                variant="solid"
                tone="primary"
                onClick={() =>
                  void copyText(
                    'jsx',
                    `<MsIcon name="${selected.name}" size={${size}} variant="${variant}" tone="${tone}" />`,
                    'React JSX',
                  )
                }
              >
                {copiedKey === 'jsx' ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                复制 React
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void copyText(
                    'wc',
                    `<ms-icon name="${selected.name}" size="${size}" variant="${variant}" tone="${tone}"></ms-icon>`,
                    'Web Component',
                  )
                }
              >
                {copiedKey === 'wc' ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                {tr('复制 WC')}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void copyText('svg', rawSvg, 'SVG 源码')}
              >
                {copiedKey === 'svg' ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                复制 SVG
              </Button>
              <Button size="sm" variant="ghost" onClick={downloadSvg}>
                <DownloadIcon size={14} />
                下载 .svg
              </Button>
            </div>
          </div>
        </div>

        <div className="sc-icon-inspector__code">
          <CodeBlock sources={codeSources} defaultOpen />
        </div>
      </section>

      {/* 128 枚图标网格画廊 */}
      <section aria-label="全部自研图标列表">
        {filtered.length === 0 ? (
          <p className="sc-empty">
            未找到匹配「{query}」的图标，试试「安全」「箭头」「sparkles」或「chart」。
          </p>
        ) : (
          <div className="sc-icons-grid">
            {filtered.map((ic) => {
              const active = ic.name === selected.name;
              return (
                <button
                  key={ic.name}
                  type="button"
                  className="sc-icon-card"
                  data-active={active ? '' : undefined}
                  onClick={() => setSelectedName(ic.name)}
                >
                  <span className="sc-icon-card__glyph">
                    <MsIcon
                      name={ic.name}
                      size={size}
                      variant={variant}
                      strokeWidth={strokeWidth}
                      tone={tone}
                      spin={spin}
                    />
                  </span>
                  <span className="sc-icon-card__name">{ic.name}</span>
                  <span className="sc-icon-card__label">{ic.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </article>
  );
}
