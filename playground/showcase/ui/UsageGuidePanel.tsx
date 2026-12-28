import { useState } from 'react';
import type { FrameworkId } from '../core/types';
import { CodeBlock, type CodeTabId } from './CodeBlock';

export interface GuideApiRow {
  readonly name: string;
  readonly type: string;
  readonly desc: string;
}

export interface UsageGuideSpec {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  /** 环境前提（例如 HTTPS / localhost / 需用户点击触发） */
  readonly requirement?: string;
  /** 不支持或离线时的自动降级策略 */
  readonly fallback?: string;
  /** 核心 Props / 回调 / 底层引擎函数说明 */
  readonly apis: ReadonlyArray<GuideApiRow>;
  /** React / Vue 3 / Web Components / 纯 JS 内核 / Node 后端多端接入代码 */
  readonly sources: Partial<Record<CodeTabId, string>>;
}

/**
 * 能力与场景专用「使用说明 + API 速查 + 多框架代码」折叠文档卡，直接挂在对应实景组件下方。
 */
export function UsageGuidePanel({
  guide,
  preferredFramework,
  defaultOpen = false,
}: {
  guide: UsageGuideSpec;
  preferredFramework?: FrameworkId;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="sc-guide" data-open={open ? '' : undefined}>
      <div className="sc-guide__head">
        <div className="sc-guide__meta">
          <span className="sc-guide__badge">使用说明</span>
          <strong className="sc-guide__title">{guide.title}</strong>
          {guide.requirement && <span className="sc-guide__pill">{guide.requirement}</span>}
        </div>
        <button
          type="button"
          className="sc-codebtn"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? '收起使用说明 ▲' : '查看用法与代码 ▼'}
        </button>
      </div>

      {open && (
        <div className="sc-guide__body">
          <p className="sc-guide__summary">{guide.summary}</p>
          {guide.fallback && (
            <p className="sc-guide__fallback">
              <strong>降级策略：</strong>
              {guide.fallback}
            </p>
          )}

          {guide.apis.length > 0 && (
            <div className="sc-table-wrap">
              <table className="sc-proptable sc-guide__table">
                <thead>
                  <tr>
                    <th>Props / 函数 / 端点</th>
                    <th>类型 / 签名</th>
                    <th>说明</th>
                  </tr>
                </thead>
                <tbody>
                  {guide.apis.map((row) => (
                    <tr key={row.name}>
                      <td>
                        <code className="sc-code-name">{row.name}</code>
                      </td>
                      <td>
                        <code className="sc-code-type">{row.type}</code>
                      </td>
                      <td>{row.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="sc-guide__code">
            <CodeBlock
              sources={guide.sources}
              preferredFramework={preferredFramework}
              defaultOpen
            />
          </div>
        </div>
      )}
    </section>
  );
}
