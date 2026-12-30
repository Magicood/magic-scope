import { Component, type ReactNode, useEffect, useRef, useState } from 'react';
import { eventExampleSources, parseEventParams } from '../core/eventSig';
import {
  getFrameworkSnippet,
  hasMultiFramework,
  mountVueDemo,
  mountWcDemo,
} from '../core/multiFramework';
import { getProps } from '../core/props';
import { getShowcaseText } from '../core/showcaseI18n';
import { useThemePrefs } from '../core/themeState';
import { buildExampleSources } from '../core/transpileDemo';
import type { ComponentDoc } from '../core/types';
import type { Control, ControlValues } from '../types';
import { CodeBlock } from '../ui/CodeBlock';
import { useControls } from '../useControls';

type ActiveFramework = 'react' | 'vue' | 'wc';

function ExternalFrameworkStage({
  id,
  fw,
  values,
}: {
  id: string;
  fw: 'vue' | 'wc';
  values: ControlValues;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const serialized = JSON.stringify(values);
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const parsed = JSON.parse(serialized) as ControlValues;
    return fw === 'vue' ? mountVueDemo(id, el, parsed) : mountWcDemo(id, el, parsed);
  }, [id, fw, serialized]);
  return <div ref={hostRef} className="sc-ext-stage" />;
}

// 设备视口档（展示容器查询自适应 + 移动端形态切换）。
const VIEWPORTS = [
  { id: 'full', label: '自适应', width: '100%' },
  { id: 'tablet', label: '平板 768', width: 'min(768px, 100%)' },
  { id: 'mobile', label: '移动 390', width: 'min(390px, 100%)' },
] as const;

// meta.spread 元素 → 对应 HTMLElement 类型(校正继承事件签名的元素泛型)。
const NATIVE_EL: Record<string, string> = {
  button: 'HTMLButtonElement',
  input: 'HTMLInputElement',
  textarea: 'HTMLTextAreaElement',
  a: 'HTMLAnchorElement',
  select: 'HTMLSelectElement',
  label: 'HTMLLabelElement',
  span: 'HTMLSpanElement',
  hr: 'HTMLHRElement',
  ul: 'HTMLUListElement',
  ol: 'HTMLOListElement',
  table: 'HTMLTableElement',
  kbd: 'HTMLElement',
};

class DemoBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return <div className="sc-demo-error">演示渲染出错:{this.state.error.message}</div>;
    }
    return this.props.children;
  }
}

function ControlField({
  control,
  value,
  onChange,
}: {
  control: Control;
  value: string | number | boolean;
  onChange: (v: string | number | boolean) => void;
}) {
  if (control.type === 'select') {
    return (
      <label className="sc-ctl">
        <span className="sc-ctl__label">{control.label}</span>
        <div className="sc-ctl__select">
          <select value={String(value)} onChange={(e) => onChange(e.target.value)}>
            {control.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </label>
    );
  }
  if (control.type === 'boolean') {
    return (
      <label className="sc-ctl sc-ctl--inline">
        <input
          type="checkbox"
          className="sc-ctl__check"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="sc-ctl__label">{control.label}</span>
      </label>
    );
  }
  if (control.type === 'number') {
    return (
      <label className="sc-ctl">
        <span className="sc-ctl__label">{control.label}</span>
        <input
          type="number"
          className="sc-ctl__input"
          value={Number(value)}
          min={control.min}
          max={control.max}
          step={control.step}
          onChange={(e) => onChange(e.target.valueAsNumber)}
        />
      </label>
    );
  }
  return (
    <label className="sc-ctl">
      <span className="sc-ctl__label">{control.label}</span>
      <input
        type="text"
        className="sc-ctl__input"
        value={String(value)}
        placeholder={control.placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function ComponentDocV2({
  doc,
  categoryLabel,
}: {
  doc: ComponentDoc;
  categoryLabel: string;
}) {
  const { meta, react } = doc;
  const prefs = useThemePrefs();
  const txt = getShowcaseText(prefs.locale);
  const { values, set, reset } = useControls(meta.controls);
  const [vp, setVp] = useState<string>('full');
  const multi = hasMultiFramework(meta.id);
  const [fw, setFw] = useState<ActiveFramework>('react');
  const props = getProps(meta.propsName ?? meta.name, meta.alsoProps, meta.spread);
  // 事件分两块:① 组件**专有**事件精写(签名 + 逐个参数 + 说明 + 调用示例);
  // ② 透传原生元素的**通用**事件不在此重复,引用「通用事件」页(仅对有 spread 的组件)。
  const isEvent = (n: string) => /^on[A-Z]/.test(n);
  const ownEvents = props.filter((p) => isEvent(p.name) && !p.native);
  const propRows = props.filter((p) => !isEvent(p.name));
  // react-docgen 把继承事件的元素泛型统一抽成 HTMLDivElement;按组件真实根元素(meta.spread)校正。
  const elType = meta.spread ? (NATIVE_EL[meta.spread] ?? 'HTMLElement') : undefined;
  const fmtEventType = (type: string) => {
    const fixed = elType ? type.replace(/HTMLDivElement/g, elType) : type;
    return fixed.replace(/^\((.+)\)$/, '$1');
  };
  const width = VIEWPORTS.find((v) => v.id === vp)?.width ?? '100%';

  return (
    <article className="sc-view">
      <header className="sc-view__head">
        <div className="sc-view__crumb">
          {categoryLabel}
          <span className="sc-badge-src" title="props 由真实 TS 类型自动抽取">
            props 源自源码 ✓
          </span>
          {multi && (
            <span className="sc-badge-fw" title="已同步提供 Vue 3 与原生 Web Components">
              React · Vue 3 · Web Components
            </span>
          )}
        </div>
        <h1 className="sc-h1">{meta.name}</h1>
        <p className="sc-summary">{meta.summary}</p>
        {meta.description && <p className="sc-desc">{meta.description}</p>}
      </header>

      <section className="sc-section">
        <div className="sc-section__head">
          <h2 className="sc-h2">演示 Demo</h2>
          <div className="sc-section__tools">
            {multi && (
              <fieldset className="sc-seg2" aria-label="框架切换">
                {(
                  [
                    ['react', 'React'],
                    ['vue', 'Vue 3'],
                    ['wc', 'Web Components'],
                  ] as const
                ).map(([k, lab]) => (
                  <button
                    key={k}
                    type="button"
                    className="sc-seg2__btn"
                    data-active={fw === k ? '' : undefined}
                    aria-pressed={fw === k}
                    onClick={() => setFw(k)}
                  >
                    {lab}
                  </button>
                ))}
              </fieldset>
            )}
            <fieldset className="sc-seg2" aria-label="视口">
              {VIEWPORTS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className="sc-seg2__btn"
                  data-active={vp === v.id ? '' : undefined}
                  aria-pressed={vp === v.id}
                  onClick={() => setVp(v.id)}
                >
                  {v.label}
                </button>
              ))}
            </fieldset>
          </div>
        </div>
        <div className={`sc-demo ${meta.controls.length === 0 ? 'sc-demo--full' : ''}`}>
          <div className="sc-demo__stage">
            <div
              className="sc-vpframe"
              data-framed={vp !== 'full' ? '' : undefined}
              style={{ inlineSize: width }}
            >
              <DemoBoundary key={`${meta.id}-${fw}`}>
                {fw === 'react' ? (
                  <react.Playground values={values} />
                ) : (
                  <ExternalFrameworkStage id={meta.id} fw={fw} values={values} />
                )}
              </DemoBoundary>
            </div>
          </div>
          {meta.controls.length > 0 && (
            <aside className="sc-demo__controls">
              <div className="sc-controls__head">
                <span>{txt.doc.controls}</span>
                <button type="button" className="sc-reset" onClick={reset}>
                  {txt.doc.reset}
                </button>
              </div>
              <div className="sc-controls__body">
                {meta.controls.map((c) => (
                  <ControlField
                    key={c.prop}
                    control={c}
                    value={values[c.prop]}
                    onChange={(v) => set(c.prop, v)}
                  />
                ))}
              </div>
            </aside>
          )}
        </div>
        {fw !== 'react' && (
          <div className="sc-fw-snippet">
            <CodeBlock
              key={`${meta.id}-${fw}`}
              defaultOpen
              preferredFramework={fw}
              sources={{
                vue: getFrameworkSnippet(meta.id, 'vue', values),
                wc: getFrameworkSnippet(meta.id, 'wc', values),
              }}
            />
          </div>
        )}
      </section>

      {react.demos.length > 0 && (
        <section className="sc-section">
          <div className="sc-section__head">
            <h2 className="sc-h2">
              {txt.doc.examples}（{multi ? 'React · Vue 3 · Web Components ✓' : 'Live ✓'}）
            </h2>
            {multi && (
              <fieldset className="sc-seg2" aria-label="示例源码框架">
                {(
                  [
                    ['react', 'React'],
                    ['vue', 'Vue 3'],
                    ['wc', 'Web Components'],
                  ] as const
                ).map(([k, lab]) => (
                  <button
                    key={k}
                    type="button"
                    className="sc-seg2__btn"
                    data-active={fw === k ? '' : undefined}
                    aria-pressed={fw === k}
                    onClick={() => setFw(k)}
                  >
                    {lab}
                  </button>
                ))}
              </fieldset>
            )}
          </div>
          <div className="sc-examples">
            {react.demos.map((d) => {
              const sources = buildExampleSources(meta.id, d.sources.react ?? '', multi);
              return (
                <div key={d.name} className="sc-example">
                  <div className="sc-example__head">
                    <strong>{d.name}</strong>
                    <span>
                      {multi
                        ? '实时渲染 · React / Vue 3 / Web Components 三端示例源码'
                        : '实时渲染 + 真实源码,同一文件'}
                    </span>
                  </div>
                  <div className="sc-example__stage">
                    <DemoBoundary>
                      <d.Comp />
                    </DemoBoundary>
                  </div>
                  <CodeBlock sources={sources} preferredFramework={fw} />
                </div>
              );
            })}
          </div>
        </section>
      )}

      {propRows.length > 0 && (
        <section className="sc-section">
          <h2 className="sc-h2">{txt.doc.props}</h2>
          <div className="sc-table-wrap">
            <table className="sc-proptable">
              <thead>
                <tr>
                  <th>名称</th>
                  <th>类型</th>
                  <th>默认值</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                {propRows.map((p) => (
                  <tr key={p.name}>
                    <td>
                      <code className="sc-code-name">{p.name}</code>
                      {p.required && (
                        <span className="sc-req" title="必填">
                          {' '}
                          *
                        </span>
                      )}
                    </td>
                    <td>
                      <code className="sc-code-type">{p.type}</code>
                    </td>
                    <td>
                      {p.default && p.default !== '—' ? (
                        <code className="sc-code-def">{p.default}</code>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>{p.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {(ownEvents.length > 0 || meta.spread) && (
        <section className="sc-section">
          <div className="sc-section__head">
            <h2 className="sc-h2">
              事件 Events{ownEvents.length > 0 ? `（${ownEvents.length} 个组件专有）` : ''}
            </h2>
            {multi && ownEvents.length > 0 && (
              <fieldset className="sc-seg2" aria-label="事件示例框架">
                {(
                  [
                    ['react', 'React'],
                    ['vue', 'Vue 3'],
                    ['wc', 'Web Components'],
                  ] as const
                ).map(([k, lab]) => (
                  <button
                    key={k}
                    type="button"
                    className="sc-seg2__btn"
                    data-active={fw === k ? '' : undefined}
                    aria-pressed={fw === k}
                    onClick={() => setFw(k)}
                  >
                    {lab}
                  </button>
                ))}
              </fieldset>
            )}
          </div>

          {ownEvents.length > 0 && (
            <div className="sc-events">
              {ownEvents.map((e) => {
                const sig = fmtEventType(e.type);
                const params = parseEventParams(sig);
                // @param 逐参说明(抽自源码,按参数名对应回调签名参数)。
                const paramDoc = (n: string) => e.params?.find((d) => d.name === n)?.description;
                return (
                  <div key={e.name} className="sc-event">
                    <div className="sc-event__head">
                      <code className="sc-code-name">{e.name}</code>
                      <code className="sc-code-type">{sig}</code>
                    </div>
                    {params.length > 0 && (
                      <div className="sc-event__params">
                        <span className="sc-event__plabel">参数</span>
                        <ul>
                          {params.map((p) => {
                            const desc = paramDoc(p.name);
                            return (
                              <li key={p.name}>
                                <code className="sc-code-name">
                                  {p.name}
                                  {p.optional ? '?' : ''}
                                </code>
                                <span className="sc-event__psep">:</span>
                                <code className="sc-code-type">{p.type}</code>
                                {desc && <span className="sc-event__pdesc">— {desc}</span>}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                    {e.description && <p className="sc-event__desc">{e.description}</p>}
                    <CodeBlock
                      sources={eventExampleSources(meta.name, meta.id, e.name, params, multi)}
                      preferredFramework={fw}
                    />
                  </div>
                );
              })}
            </div>
          )}

          {meta.spread && (
            <p className="sc-event__native">
              + 透传原生 <code>&lt;{meta.spread}&gt;</code> 的全部标准事件（React{' '}
              <code>onClick</code> / Vue 3 <code>@click</code> / Web Components{' '}
              <code>addEventListener('click', …)</code>）—— 完整三框架映射清单与示例见{' '}
              <a href="#/~events">通用事件 →</a>
            </p>
          )}
        </section>
      )}
    </article>
  );
}
