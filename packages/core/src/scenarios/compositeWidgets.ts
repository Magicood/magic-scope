/**
 * 复杂业务复合组件无头数据模型与纯函数状态引擎：
 * - NotificationCenter：未读计数、分类过滤、已读/全部已读/删除
 * - ChatThread：多角色消息流、代码片段、快捷指令与行内操作按钮
 * - ProFilterBar：多维组合筛选、已选标签解析与自定义视图保存
 * - OrgChart：交互式组织架构 / 值班决策树展开折叠与节点统计
 */

export type NotificationCategory = 'all' | 'unread' | 'alert' | 'system' | 'mention';
export type NotificationTone = 'info' | 'success' | 'warning' | 'danger';

export interface NotificationItem {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly category: Exclude<NotificationCategory, 'all' | 'unread'>;
  readonly time: string;
  readonly read: boolean;
  readonly tone?: NotificationTone | undefined;
  readonly actionLabel?: string | undefined;
}

export function countUnreadNotifications(items: readonly NotificationItem[]): number {
  let count = 0;
  for (const item of items) {
    if (!item.read) count++;
  }
  return count;
}

export function filterNotifications(
  items: readonly NotificationItem[],
  category: NotificationCategory,
): NotificationItem[] {
  if (category === 'all') return [...items];
  if (category === 'unread') return items.filter((item) => !item.read);
  return items.filter((item) => item.category === category);
}

export function markNotificationRead(
  items: readonly NotificationItem[],
  id: string,
): NotificationItem[] {
  return items.map((item) => (item.id === id ? { ...item, read: true } : item));
}

export function markAllNotificationsRead(items: readonly NotificationItem[]): NotificationItem[] {
  return items.map((item) => (item.read ? item : { ...item, read: true }));
}

export function removeNotification(
  items: readonly NotificationItem[],
  id: string,
): NotificationItem[] {
  return items.filter((item) => item.id !== id);
}

/* —— ChatThread —— */

export type ChatMessageRole = 'user' | 'assistant' | 'system';

export interface ChatActionChip {
  readonly id: string;
  readonly label: string;
  readonly tone?: 'primary' | 'success' | 'warning' | 'danger' | undefined;
}

export interface ChatMessage {
  readonly id: string;
  readonly role: ChatMessageRole;
  readonly author: string;
  readonly content: string;
  readonly time: string;
  readonly code?: string | undefined;
  readonly streaming?: boolean | undefined;
  readonly actions?: readonly ChatActionChip[] | undefined;
}

export function appendChatMessage(
  messages: readonly ChatMessage[],
  message: ChatMessage,
): ChatMessage[] {
  return [...messages, message];
}

/* —— ProFilterBar —— */

export interface FilterFieldOption {
  readonly value: string;
  readonly label: string;
}

export interface FilterFieldDef {
  readonly key: string;
  readonly label: string;
  readonly type: 'select' | 'text';
  readonly options?: readonly FilterFieldOption[] | undefined;
  readonly placeholder?: string | undefined;
  readonly advanced?: boolean | undefined;
}

export type FilterValues = Readonly<Record<string, string>>;

export interface SavedFilterView {
  readonly id: string;
  readonly name: string;
  readonly keyword: string;
  readonly values: FilterValues;
}

export interface ActiveFilterTag {
  readonly key: string;
  readonly label: string;
  readonly valueLabel: string;
}

export function countActiveFilters(keyword: string, values: FilterValues): number {
  let count = keyword.trim() ? 1 : 0;
  for (const val of Object.values(values)) {
    if (val && val !== 'all') count++;
  }
  return count;
}

export function getActiveFilterTags(
  keyword: string,
  values: FilterValues,
  fields: readonly FilterFieldDef[],
): ActiveFilterTag[] {
  const tags: ActiveFilterTag[] = [];
  const trimmed = keyword.trim();
  if (trimmed) {
    tags.push({ key: '__keyword__', label: '关键词', valueLabel: trimmed });
  }
  for (const field of fields) {
    const val = values[field.key];
    if (!val || val === 'all') continue;
    const opt = field.options?.find((o) => o.value === val);
    tags.push({
      key: field.key,
      label: field.label,
      valueLabel: opt ? opt.label : val,
    });
  }
  return tags;
}

/* —— OrgChart —— */

export type OrgNodeStatus = 'online' | 'busy' | 'oncall' | 'offline';

export interface OrgNode {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly department?: string | undefined;
  readonly status?: OrgNodeStatus | undefined;
  readonly badge?: string | undefined;
  readonly children?: readonly OrgNode[] | undefined;
}

export function countOrgNodes(root: OrgNode): number {
  let total = 1;
  if (root.children) {
    for (const child of root.children) {
      total += countOrgNodes(child);
    }
  }
  return total;
}

export function flattenOrgNodes(root: OrgNode): OrgNode[] {
  const result: OrgNode[] = [root];
  if (root.children) {
    for (const child of root.children) {
      result.push(...flattenOrgNodes(child));
    }
  }
  return result;
}

export function toggleOrgNodeCollapse(collapsedIds: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(collapsedIds);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}
