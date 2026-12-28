import {
  type ChatActionChip,
  type ChatMessage,
  countActiveFilters,
  countOrgNodes,
  countUnreadNotifications,
  cx,
  type FilterFieldDef,
  type FilterValues,
  filterNotifications,
  getActiveFilterTags,
  type NotificationCategory,
  type NotificationItem,
  type OrgNode,
  type SavedFilterView,
  toggleOrgNodeCollapse,
} from '@magic-scope/core';
import { useMemo, useState } from 'react';

/* ============================================================================
 * NotificationCenter —— 消息通知中心（未读角标 / 分类过滤 / 免打扰 / 批处理）
 * ============================================================================ */

export interface NotificationCenterProps {
  readonly items: readonly NotificationItem[];
  readonly onMarkRead?: ((id: string) => void) | undefined;
  readonly onMarkAllRead?: (() => void) | undefined;
  readonly onDelete?: ((id: string) => void) | undefined;
  readonly onAction?: ((item: NotificationItem) => void) | undefined;
  readonly dnd?: boolean | undefined;
  readonly onToggleDnd?: ((next: boolean) => void) | undefined;
  readonly title?: string | undefined;
  readonly className?: string | undefined;
}

const NOTIF_TABS: readonly { key: NotificationCategory; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'unread', label: '未读' },
  { key: 'alert', label: '告警' },
  { key: 'system', label: '系统' },
  { key: 'mention', label: '提及' },
];

export function NotificationCenter({
  items,
  onMarkRead,
  onMarkAllRead,
  onDelete,
  onAction,
  dnd = false,
  onToggleDnd,
  title = '消息通知中心',
  className,
}: NotificationCenterProps) {
  const [category, setCategory] = useState<NotificationCategory>('all');
  const unread = useMemo(() => countUnreadNotifications(items), [items]);
  const visible = useMemo(() => filterNotifications(items, category), [category, items]);

  return (
    <section className={cx('ms-notif', className)}>
      <div className="ms-notif__head">
        <div className="ms-notif__title-row">
          <h3 className="ms-notif__title">{title}</h3>
          <span className="ms-notif__badge">{unread}</span>
        </div>
        <div className="ms-notif__actions">
          {onToggleDnd ? (
            <button
              type="button"
              className="ms-notif__tool-btn"
              data-active={dnd ? '' : undefined}
              onClick={() => onToggleDnd(!dnd)}
            >
              {dnd ? '已免打扰' : '免打扰'}
            </button>
          ) : null}
          {onMarkAllRead ? (
            <button
              type="button"
              className="ms-notif__tool-btn"
              disabled={unread === 0}
              onClick={onMarkAllRead}
            >
              全部已读
            </button>
          ) : null}
        </div>
      </div>

      <div className="ms-notif__tabs" role="tablist" aria-label="通知分类">
        {NOTIF_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={category === tab.key}
            className="ms-notif__tab"
            data-active={category === tab.key ? '' : undefined}
            onClick={() => setCategory(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="ms-notif__list">
        {visible.length === 0 ? (
          <div className="ms-notif__empty">当前分类下暂无待处理消息</div>
        ) : (
          visible.map((item) => (
            <article
              key={item.id}
              className="ms-notif__item"
              data-unread={!item.read ? '' : undefined}
            >
              <span
                className={cx('ms-notif__dot', item.tone && `ms-notif__dot--${item.tone}`)}
                aria-hidden="true"
              />
              <div className="ms-notif__body">
                <div className="ms-notif__item-head">
                  <span className="ms-notif__item-title">{item.title}</span>
                  <span className="ms-notif__time">{item.time}</span>
                </div>
                <p className="ms-notif__msg">{item.message}</p>
              </div>
              <div className="ms-notif__item-ops">
                {item.actionLabel && onAction ? (
                  <button
                    type="button"
                    className="ms-notif__mini-btn"
                    onClick={() => onAction(item)}
                  >
                    {item.actionLabel}
                  </button>
                ) : null}
                {!item.read && onMarkRead ? (
                  <button
                    type="button"
                    className="ms-notif__mini-btn"
                    onClick={() => onMarkRead(item.id)}
                  >
                    已读
                  </button>
                ) : null}
                {onDelete ? (
                  <button
                    type="button"
                    className="ms-notif__mini-btn"
                    aria-label={`删除 ${item.title}`}
                    onClick={() => onDelete(item.id)}
                  >
                    ×
                  </button>
                ) : null}
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

/* ============================================================================
 * ChatThread —— AI / 协同对话流（流式光标 / 代码复制 / 快捷指令 / 行内动作）
 * ============================================================================ */

export interface ChatThreadProps {
  readonly messages: readonly ChatMessage[];
  readonly onSend?: ((text: string) => void) | undefined;
  readonly onActionClick?: ((message: ChatMessage, action: ChatActionChip) => void) | undefined;
  readonly quickPrompts?: readonly string[] | undefined;
  readonly placeholder?: string | undefined;
  readonly title?: string | undefined;
  readonly subtitle?: string | undefined;
  readonly busy?: boolean | undefined;
  readonly className?: string | undefined;
}

export function ChatThread({
  messages,
  onSend,
  onActionClick,
  quickPrompts = [],
  placeholder = '输入指令、排障问题或业务需求…',
  title = '智能协同对话流',
  subtitle = '支持快捷指令、代码片段一键复制与行内动作执行',
  busy = false,
  className,
}: ChatThreadProps) {
  const [draft, setDraft] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const submit = () => {
    const text = draft.trim();
    if (!text || busy) return;
    setDraft('');
    onSend?.(text);
  };

  const copyCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard?.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      /* noop */
    }
  };

  return (
    <section className={cx('ms-chat', className)}>
      <div className="ms-chat__head">
        <div>
          <h3 className="ms-chat__title">{title}</h3>
          <p className="ms-chat__sub">{subtitle}</p>
        </div>
      </div>

      <div className="ms-chat__stream" role="log" aria-live="polite">
        {messages.map((msg) => (
          <div key={msg.id} className={cx('ms-chat__msg', `ms-chat__msg--${msg.role}`)}>
            {msg.role !== 'system' ? (
              <div className="ms-chat__meta">
                <span>{msg.author}</span>
                <span>{msg.time}</span>
              </div>
            ) : null}
            <div className="ms-chat__bubble">
              {msg.content}
              {msg.streaming ? <span className="ms-chat__cursor" aria-hidden="true" /> : null}
            </div>
            {msg.code ? (
              <div className="ms-chat__code-wrap">
                <div className="ms-chat__code-bar">
                  <span>snippet</span>
                  <button
                    type="button"
                    className="ms-notif__mini-btn"
                    onClick={() => void copyCode(msg.id, msg.code ?? '')}
                  >
                    {copiedId === msg.id ? '已复制' : '复制代码'}
                  </button>
                </div>
                <pre className="ms-chat__code">
                  <code>{msg.code}</code>
                </pre>
              </div>
            ) : null}
            {msg.actions && msg.actions.length > 0 ? (
              <div className="ms-chat__chips">
                {msg.actions.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    className={cx('ms-chat__chip', act.tone && `ms-chat__chip--${act.tone}`)}
                    onClick={() => onActionClick?.(msg, act)}
                  >
                    {act.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      {quickPrompts.length > 0 ? (
        <div className="ms-chat__chips">
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="ms-chat__chip"
              disabled={busy}
              onClick={() => onSend?.(prompt)}
            >
              ✦ {prompt}
            </button>
          ))}
        </div>
      ) : null}

      {onSend ? (
        <form
          className="ms-chat__composer"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <input
            type="text"
            className="ms-chat__input"
            value={draft}
            placeholder={placeholder}
            disabled={busy}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" className="ms-chat__send" disabled={busy || !draft.trim()}>
            {busy ? '思考中…' : '发送'}
          </button>
        </form>
      ) : null}
    </section>
  );
}

/* ============================================================================
 * ProFilterBar —— 高级多维筛选组合栏（折叠高级条件 + 已选标签 + 保存视图）
 * ============================================================================ */

export interface ProFilterBarProps {
  readonly fields: readonly FilterFieldDef[];
  readonly keyword: string;
  readonly values: FilterValues;
  readonly onKeywordChange: (keyword: string) => void;
  readonly onValuesChange: (values: FilterValues) => void;
  readonly onReset?: (() => void) | undefined;
  readonly savedViews?: readonly SavedFilterView[] | undefined;
  readonly onSaveView?: ((name: string) => void) | undefined;
  readonly onApplyView?: ((view: SavedFilterView) => void) | undefined;
  readonly resultCount?: number | undefined;
  readonly searchPlaceholder?: string | undefined;
  readonly className?: string | undefined;
}

export function ProFilterBar({
  fields,
  keyword,
  values,
  onKeywordChange,
  onValuesChange,
  onReset,
  savedViews = [],
  onSaveView,
  onApplyView,
  resultCount,
  searchPlaceholder = '输入关键词实时检索…',
  className,
}: ProFilterBarProps) {
  const [expanded, setExpanded] = useState(false);
  const [savingView, setSavingView] = useState(false);
  const [viewName, setViewName] = useState('');

  const primaryFields = useMemo(() => fields.filter((f) => !f.advanced), [fields]);
  const advancedFields = useMemo(() => fields.filter((f) => f.advanced), [fields]);
  const activeTags = useMemo(
    () => getActiveFilterTags(keyword, values, fields),
    [fields, keyword, values],
  );
  const activeCount = countActiveFilters(keyword, values);

  const renderField = (field: FilterFieldDef) => {
    const fieldId = `ms-filter-${field.key}`;
    return (
      <div key={field.key} className="ms-filterbar__field">
        <label htmlFor={fieldId} className="ms-filterbar__label">
          {field.label}
        </label>
        {field.type === 'select' ? (
          <select
            id={fieldId}
            className="ms-filterbar__control"
            value={values[field.key] ?? 'all'}
            onChange={(e) => onValuesChange({ ...values, [field.key]: e.target.value })}
          >
            {(field.options ?? []).map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            id={fieldId}
            type="text"
            className="ms-filterbar__control"
            value={values[field.key] ?? ''}
            placeholder={field.placeholder ?? ''}
            onChange={(e) => onValuesChange({ ...values, [field.key]: e.target.value })}
          />
        )}
      </div>
    );
  };

  const clearAll = () => {
    onKeywordChange('');
    onValuesChange({});
    onReset?.();
  };

  const removeTag = (key: string) => {
    if (key === '__keyword__') {
      onKeywordChange('');
    } else {
      const next = { ...values };
      delete next[key];
      onValuesChange(next);
    }
  };

  return (
    <section className={cx('ms-filterbar', className)}>
      <div className="ms-filterbar__row">
        <input
          type="search"
          className="ms-filterbar__search"
          value={keyword}
          placeholder={searchPlaceholder}
          onChange={(e) => onKeywordChange(e.target.value)}
        />
        {primaryFields.map(renderField)}
        {advancedFields.length > 0 ? (
          <button
            type="button"
            className="ms-filterbar__btn"
            data-active={expanded ? '' : undefined}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? '收起高级条件 ▲' : `高级筛选 (${advancedFields.length}) ▼`}
          </button>
        ) : null}
        {activeCount > 0 ? (
          <button type="button" className="ms-filterbar__btn" onClick={clearAll}>
            重置 ({activeCount})
          </button>
        ) : null}
        {typeof resultCount === 'number' ? (
          <span className="ms-filterbar__count">命中 {resultCount} 项</span>
        ) : null}
      </div>

      {expanded && advancedFields.length > 0 ? (
        <div className="ms-filterbar__row">{advancedFields.map(renderField)}</div>
      ) : null}

      {activeTags.length > 0 ? (
        <div className="ms-filterbar__tags">
          {activeTags.map((tag) => (
            <button
              key={tag.key}
              type="button"
              className="ms-filterbar__tag"
              onClick={() => removeTag(tag.key)}
            >
              <span>
                {tag.label}: {tag.valueLabel}
              </span>
              <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      ) : null}

      {savedViews.length > 0 || onSaveView ? (
        <div className="ms-filterbar__views">
          <span className="ms-filterbar__label">快捷视图：</span>
          {savedViews.map((view) => (
            <button
              key={view.id}
              type="button"
              className="ms-filterbar__view-pill"
              onClick={() => onApplyView?.(view)}
            >
              ★ {view.name}
            </button>
          ))}
          {onSaveView && !savingView ? (
            <button
              type="button"
              className="ms-filterbar__view-pill"
              onClick={() => setSavingView(true)}
            >
              + 保存当前筛选
            </button>
          ) : null}
          {onSaveView && savingView ? (
            <>
              <input
                type="text"
                className="ms-filterbar__control"
                value={viewName}
                placeholder="输入视图名称…"
                onChange={(e) => setViewName(e.target.value)}
              />
              <button
                type="button"
                className="ms-filterbar__btn"
                onClick={() => {
                  const trimmed = viewName.trim();
                  if (trimmed) {
                    onSaveView(trimmed);
                    setViewName('');
                    setSavingView(false);
                  }
                }}
              >
                保存
              </button>
              <button
                type="button"
                className="ms-filterbar__btn"
                onClick={() => setSavingView(false)}
              >
                取消
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/* ============================================================================
 * OrgChart —— 交互式组织架构 / 值班决策树图（折叠展开 / 缩放 / 状态指示）
 * ============================================================================ */

export interface OrgChartProps {
  readonly root: OrgNode;
  readonly selectedId?: string | undefined;
  readonly onSelect?: ((node: OrgNode) => void) | undefined;
  readonly title?: string | undefined;
  readonly className?: string | undefined;
}

export function OrgChart({
  root,
  selectedId,
  onSelect,
  title = '组织架构与响应链路图',
  className,
}: OrgChartProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [zoom, setZoom] = useState(1);
  const totalNodes = useMemo(() => countOrgNodes(root), [root]);

  const renderBranch = (node: OrgNode) => {
    const children = node.children ?? [];
    const isCollapsed = collapsed.has(node.id);
    return (
      <div key={node.id} className="ms-org__branch">
        <button
          type="button"
          className="ms-org__node"
          data-selected={selectedId === node.id ? '' : undefined}
          onClick={() => onSelect?.(node)}
        >
          <div className="ms-org__node-head">
            <span className="ms-org__node-name">{node.name}</span>
            <span
              className={cx('ms-org__status', node.status && `ms-org__status--${node.status}`)}
              title={node.status ?? 'offline'}
            />
          </div>
          <span className="ms-org__node-title">{node.title}</span>
          {node.department || node.badge ? (
            <div className="ms-org__node-foot">
              <span>{node.department ?? ''}</span>
              {node.badge ? <strong>{node.badge}</strong> : null}
            </div>
          ) : null}
        </button>

        {children.length > 0 ? (
          <button
            type="button"
            className="ms-org__toggle"
            onClick={() => setCollapsed((prev) => toggleOrgNodeCollapse(prev, node.id))}
          >
            {isCollapsed ? `展开 ${children.length} 个下级` : `收起 (${children.length})`}
          </button>
        ) : null}

        {children.length > 0 && !isCollapsed ? (
          <div className="ms-org__children">{children.map(renderBranch)}</div>
        ) : null}
      </div>
    );
  };

  return (
    <section className={cx('ms-org', className)}>
      <div className="ms-org__toolbar">
        <h3 className="ms-org__title">
          {title} · {totalNodes} 节点
        </h3>
        <div className="ms-org__controls">
          <button
            type="button"
            className="ms-org__ctrl-btn"
            onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.1).toFixed(2))))}
          >
            −
          </button>
          <button type="button" className="ms-org__ctrl-btn" onClick={() => setZoom(1)}>
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            className="ms-org__ctrl-btn"
            onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
          >
            +
          </button>
          <button
            type="button"
            className="ms-org__ctrl-btn"
            onClick={() => setCollapsed(new Set())}
          >
            全部展开
          </button>
        </div>
      </div>

      <div className="ms-org__canvas">
        <div className="ms-org__tree" style={{ transform: `scale(${zoom})` }}>
          {renderBranch(root)}
        </div>
      </div>
    </section>
  );
}
