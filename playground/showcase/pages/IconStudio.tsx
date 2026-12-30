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

const VARIANT_META: ReadonlyArray<{
  value: IconVariant;
  shortLabel: string;
  optionLabel: string;
}> = [
  { value: 'outline', shortLabel: '空心 outline', optionLabel: 'outline · 空心线条' },
  { value: 'duotone', shortLabel: '双色 duotone', optionLabel: 'duotone · 双色通透' },
  { value: 'solid', shortLabel: '实心 solid', optionLabel: 'solid · 实心填充' },
];

const TONE_OPTIONS: ReadonlyArray<{ value: IconTone; label: string; swatch: string }> = [
  { value: 'inherit', label: 'inherit · 跟随文字', swatch: 'var(--ms-color-fg)' },
  { value: 'primary', label: 'primary · 品牌主色', swatch: 'var(--ms-color-primary)' },
  { value: 'accent', label: 'accent · 强调辅色', swatch: 'var(--ms-color-accent)' },
  { value: 'success', label: 'success · 成功绿', swatch: 'var(--ms-color-success)' },
  { value: 'warning', label: 'warning · 警示琥珀', swatch: 'var(--ms-color-warning)' },
  { value: 'danger', label: 'danger · 危险红', swatch: 'var(--ms-color-danger)' },
  { value: 'info', label: 'info · 信息蓝', swatch: 'var(--ms-color-info)' },
  { value: 'muted', label: 'muted · 柔和灰', swatch: 'var(--ms-color-fg-muted)' },
];

/** `@magic-scope/icons` 纯自研多框架极光几何图标库画廊与在线定制台。 */
export function IconStudio() {
  const prefs = useThemePrefs();
  const tr = useShowcaseTranslator(prefs.locale);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<IconCategory | 'all'>('all');
  const [variant, setVariant] = useState<IconVariant>('solid');
  const [tone, setTone] = useState<IconTone>('primary');
  const [size, setSize] = useState(24);
  const [strokeWidth, setStrokeWidth] = useState(1.75);
  const [showGrid, setShowGrid] = useState(true);
  const [spin, setSpin] = useState(false);
  const [selectedName, setSelectedName] = useState<string>('pay-alipay');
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

// 1. 通用名称寻址（支持全部 152 枚内置 + 自定义注册图标，含 24 枚金融与支付专题）
<MsIcon ${attrsReact} />

// 2. 子树统一设定默认线宽 / 填充风格（outline 空心 / duotone 双色 / solid 实心镂空）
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

// 1. SSR / 邮件模板直接输出纯 SVG 字符串（solid 模式下自动生成 <mask> 内部镂空）
const svg = renderIconSvg('${selected.name}', {
  size: ${size},
  variant: '${variant}',
  strokeWidth: ${strokeWidth},
  tone: '${tone}',
});

// 2. 编译内联 SVG <symbol> 雪碧图（${spritePreview.length} bytes）
const sprite = createIconSprite(['${selected.name}'], 'ms-icon-', '${variant}');

// 3. 本地业务白标自定义图标注册（fillable 标记主体面域，cutout 标记实心态镂空细节）
registerIcons([
  {
    name: 'brand-custom',
    label: '企业自定义标',
    category: 'finance',
    keywords: ['brand', 'pay'],
    nodes: [
      { tag: 'circle', attrs: { cx: 12, cy: 12, r: 9 }, fillable: true },
      { tag: 'polyline', attrs: { points: '8.5 12.2 11 14.6 15.6 9.8' }, cutout: true },
    ],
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
          <SparklesIcon size={14} variant="solid" tone="primary" />
          {tr('@magic-scope/icons · 152 枚 100% 纯自研极光几何图标体系')}
        </div>
        <h1 className="sc-studio-hero__title">
          {tr('零外部图标包依赖，')}
          <span className="sc-studio-hero__accent">{tr('空心 / 双色 / 实心三态多端直出')}</span>
        </h1>
        <p className="sc-studio-hero__desc">
          {tr(
            '全部 152 枚图标（含 24 枚金融与支付方式专题）均在 24×24 光学网格手工绘制，原生支持 outline 空心线条、duotone 双色通透与 solid 真·实心填充（SVG mask 内部细节镂空，深浅背景通吃），一套定义驱动 React、Vue 3、Web Components 与 SVG Sprite。',
          )}
        </p>

        {/* 一键全局空心 / 双色 / 实心快速切换条 */}
        <div className="sc-icons-variant-bar" role="toolbar" aria-label={tr('全局填充风格切换')}>
          {VARIANT_META.map((v) => {
            const active = variant === v.value;
            return (
              <button
                key={v.value}
                type="button"
                aria-pressed={active}
                className="sc-variant-pill"
                data-active={active ? '' : undefined}
                onClick={() => setVariant(v.value)}
              >
                <MsIcon name={selected.name} size={18} variant={v.value} tone={tone} />
                <span>{tr(v.shortLabel)}</span>
              </button>
            );
          })}
        </div>

        <div className="sc-icons-toolbar">
          <div className="sc-icons-toolbar__search">
            <Input
              size="sm"
              clearable
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery('')}
              placeholder={tr(
                '搜索中英文图标名或关键词（如：支付宝、微信、银联、钱包、K线、安全）…',
              )}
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
              options={VARIANT_META.map((o) => ({ value: o.value, label: tr(o.optionLabel) }))}
              onChange={(v) => setVariant(String(v) as IconVariant)}
            />
          </div>

          <div className="sc-icons-toolbar__ctl">
            <span className="sc-ctl__label">{tr('色调 Tone')}</span>
            <Select
              size="sm"
              aria-label={tr('图标色调')}
              value={tone}
              options={TONE_OPTIONS.map((o) => ({
                value: o.value,
                label: tr(o.label),
                icon: (
                  <span
                    aria-hidden="true"
                    style={{
                      display: 'inline-block',
                      inlineSize: 10,
                      blockSize: 10,
                      borderRadius: '999px',
                      backgroundColor: o.swatch,
                      border: '1px solid var(--ms-color-border-strong)',
                    }}
                  />
                ),
              }))}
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
              aria-label={tr('描边线宽')}
              min={1.25}
              max={2.5}
              step={0.25}
              value={strokeWidth}
              onValueChange={setStrokeWidth}
            />
          </div>

          <div className="sc-icons-toolbar__switches">
            <Switch size="sm" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)}>
              {tr('24×24 光学网格')}
            </Switch>
            <Switch size="sm" checked={spin} onChange={(e) => setSpin(e.target.checked)}>
              {tr('持续旋转')}
            </Switch>
          </div>
        </div>

        <div className="sc-icons-cats" role="tablist" aria-label={tr('图标分类筛选')}>
          <button
            type="button"
            role="tab"
            aria-selected={category === 'all'}
            className="sc-mode-btn"
            data-active={category === 'all' ? '' : undefined}
            onClick={() => setCategory('all')}
          >
            {tr('全部')} ({catCounts.all})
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
              {tr(cat.label)} ({catCounts[cat.id] ?? 0})
            </button>
          ))}
        </div>
      </header>

      {/* 选中图标实时检查器 + 三风格同屏对比 + React / Vue 3 / Web Components 同步验证 */}
      <section className="sc-icon-inspector" aria-label={tr('当前图标实时检查与代码导出')}>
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
            <p className="ms-browser-sub">
              {tr('关键词：')}
              {selected.keywords.join(' · ')}
            </p>

            {/* 空心 / 双色 / 实心 三态并排实时对比（点击直接切换全站风格） */}
            <div
              className="sc-icon-variant-trio"
              role="toolbar"
              aria-label={tr('空心双色实心三态对比')}
            >
              {VARIANT_META.map((v) => {
                const active = variant === v.value;
                return (
                  <button
                    key={v.value}
                    type="button"
                    aria-pressed={active}
                    className="sc-icon-trio-tile"
                    data-active={active ? '' : undefined}
                    onClick={() => setVariant(v.value)}
                  >
                    <MsIcon
                      name={selected.name}
                      size={28}
                      variant={v.value}
                      strokeWidth={strokeWidth}
                      tone={tone}
                      spin={spin}
                    />
                    <span>{tr(v.shortLabel)}</span>
                  </button>
                );
              })}
            </div>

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
                {tr('复制 React')}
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
                {tr('复制 SVG')}
              </Button>
              <Button size="sm" variant="ghost" onClick={downloadSvg}>
                <DownloadIcon size={14} />
                {tr('下载 .svg')}
              </Button>
            </div>
          </div>
        </div>

        <div className="sc-icon-inspector__code">
          <CodeBlock sources={codeSources} defaultOpen />
        </div>
      </section>

      {/* 152 枚图标网格画廊 */}
      <section aria-label={tr('全部自研图标列表')}>
        {filtered.length === 0 ? (
          <p className="sc-empty">
            {tr('未找到匹配的图标，试试「支付宝」「微信」「银联」「钱包」「K线」或「安全」。')}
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
