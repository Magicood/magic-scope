import {
  type ChatMessage,
  evaluateQueryGroup,
  type KanbanColumnData,
  type NotificationItem,
  type OrgNode,
  type QueryRuleGroup,
} from '@magic-scope/core';
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import {
  buildClusterNodes,
  type ClusterNodeRow,
  INITIAL_ALERT_RULES,
  RELEASE_KANBAN_COLUMNS,
} from '../data/aetherData';

export interface IncidentEntry {
  readonly id: string;
  readonly nodeId: string;
  readonly title: string;
  readonly detail: string;
  readonly severity: 'critical' | 'warning' | 'info';
  readonly status: 'open' | 'silenced' | 'resolved';
  readonly time: string;
  readonly region: string;
}

export const ONCALL_ORG_ROOT: OrgNode = {
  id: 'sre-ic',
  name: '林远 · 值班总指挥',
  title: 'Incident Commander',
  department: 'Aether SRE',
  status: 'oncall',
  badge: 'L1 响应 < 2m',
  children: [
    {
      id: 'sre-net',
      name: '周宁 · 边缘网关组',
      title: 'Edge Network Lead',
      department: '亚太 / 欧洲边缘',
      status: 'online',
      badge: 'WAF + QUIC',
      children: [
        { id: 'sre-sh', name: '林澈', title: '华东可用区值班', status: 'online' },
        { id: 'sre-sg', name: '陈墨', title: '新加坡边缘值班', status: 'busy' },
      ],
    },
    {
      id: 'sre-data',
      name: '苏衡 · 核心数据组',
      title: 'Storage & Queue Lead',
      department: '消息总线 / 审计',
      status: 'oncall',
      badge: '99.99%',
      children: [{ id: 'sre-sse', name: '沈宁', title: '实时流与观测值班', status: 'online' }],
    },
  ],
};

function buildInitialIncidents(): IncidentEntry[] {
  const templates = [
    [
      '边缘网关 TLS 握手延迟尖刺',
      '亚太-新加坡',
      'critical',
      'P99 在 90 秒内从 24ms 攀升至 186ms，已触发自动限流保护。',
    ],
    [
      '实时信令通道连接池接近阈值',
      '华东-上海',
      'warning',
      '当前活跃长连接占比 84%，建议水平扩容 2 个边缘副本。',
    ],
    [
      '资产转码队列短暂积压',
      '欧洲-法兰克福',
      'warning',
      '批处理队列待消费 1,420 条，预计 3 分钟内消化完成。',
    ],
    [
      '金丝雀 v0.4.0 自动基线对比通过',
      '亚太-东京',
      'info',
      '零 5xx 错误，内存占用较上版本下降 11.4%。',
    ],
  ] as const;
  return Array.from({ length: 24 }, (_, idx) => {
    const t = templates[idx % templates.length] ?? templates[0];
    return {
      id: `INC-${4200 - idx}`,
      nodeId: `NODE-${String(((idx * 13 + 4) % 500) + 1).padStart(5, '0')}`,
      title: `${t[0]} #${4200 - idx}`,
      region: t[1],
      severity: t[2],
      status: idx < 5 ? 'open' : idx % 3 === 0 ? 'silenced' : 'resolved',
      time: idx === 0 ? '刚刚' : `${idx * 4} 分钟前`,
      detail: t[3],
    };
  });
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'nt-1',
    title: 'NODE-00004 边缘节点降级告警',
    message: '亚太-新加坡可用区 P99 延迟达到 186ms，超过 95ms SLO 红线。',
    category: 'alert',
    time: '刚刚',
    read: false,
    tone: 'danger',
    actionLabel: '定位节点',
  },
  {
    id: 'nt-2',
    title: '金丝雀发布 v0.4.0 等待放量审批',
    message: '10% 灰度流量连续 15 分钟零异常，可推进至 50% 放量阶段。',
    category: 'system',
    time: '6 分钟前',
    read: false,
    tone: 'info',
    actionLabel: '前往发布台',
  },
  {
    id: 'nt-3',
    title: '@周宁 邀请你协同排查实时信令',
    message: '请复核上海节点连接池配置 Diff 并在看板中更新应急卡片。',
    category: 'mention',
    time: '18 分钟前',
    read: true,
    tone: 'warning',
  },
];

export interface AetherStoreValue {
  nodes: ClusterNodeRow[];
  filteredNodes: ClusterNodeRow[];
  queryGroup: QueryRuleGroup;
  querySql: string;
  queryFilterEnabled: boolean;
  setQueryFilterEnabled: (next: boolean) => void;
  updateQuery: (group: QueryRuleGroup, sql: string) => void;
  editNodeCell: (rowId: string, colKey: string, nextVal: string) => void;
  selectedNode: ClusterNodeRow | null;
  selectNodeById: (id: string | null) => void;
  injectFault: (nodeId: string) => void;
  healNode: (nodeId: string) => void;
  batchHealNodes: (nodeIds: string[]) => void;
  escalateToKanban: (
    title: string,
    description: string,
    priority?: 'urgent' | 'high' | 'medium',
  ) => void;
  kanbanColumns: KanbanColumnData[];
  kanbanVersion: number;
  notifications: NotificationItem[];
  unreadCount: number;
  dnd: boolean;
  setDnd: (next: boolean) => void;
  markNotifRead: (id: string) => void;
  markAllNotifRead: () => void;
  deleteNotif: (id: string) => void;
  incidents: IncidentEntry[];
  refreshIncidents: () => Promise<void>;
  actOnIncident: (id: string, action: 'silence' | 'resolve' | 'escalate') => void;
  canaryStep: number;
  canaryPct: number;
  advanceCanary: () => void;
  rollbackCanary: () => void;
  copilotMessages: ChatMessage[];
  sendCopilotPrompt: (text: string) => void;
  executeCopilotAction: (actionId: string) => void;
  healthyCount: number;
  degradedCount: number;
  avgP99: number;
}

const AetherContext = createContext<AetherStoreValue | null>(null);

export function AetherStoreProvider({ children }: { children: ReactNode }) {
  const [nodes, setNodes] = useState<ClusterNodeRow[]>(() => buildClusterNodes(10000));
  const [queryGroup, setQueryGroup] = useState<QueryRuleGroup>(INITIAL_ALERT_RULES);
  const [querySql, setQuerySql] = useState("(status != '健康') AND (p99Ms > 95 OR cpuPct > 80)");
  const [queryFilterEnabled, setQueryFilterEnabled] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [kanbanColumns, setKanbanColumns] = useState<KanbanColumnData[]>(RELEASE_KANBAN_COLUMNS);
  const [kanbanVersion, setKanbanVersion] = useState(1);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [dnd, setDnd] = useState(false);
  const [incidents, setIncidents] = useState<IncidentEntry[]>(buildInitialIncidents);
  const [canaryStep, setCanaryStep] = useState(1);
  const [canaryPct, setCanaryPct] = useState(10);
  const [copilotMessages, setCopilotMessages] = useState<ChatMessage[]>([
    {
      id: 'cp-init',
      role: 'assistant',
      author: 'Aether Ops Copilot',
      content:
        '已实时挂载 10,000 节点遥测总线与发布流水线。你可以让我诊断当前高延迟节点，或直接点击消息内的按钮执行真实自愈与切流操作。',
      time: '刚刚',
      actions: [
        { id: 'diag-top', label: '扫描高危降级节点', tone: 'primary' },
        { id: 'heal-top5', label: '一键自愈首批降级节点', tone: 'success' },
      ],
    },
  ]);

  const filteredNodes = useMemo(() => {
    if (!queryFilterEnabled) return nodes;
    return nodes.filter((row) => evaluateQueryGroup(queryGroup, row));
  }, [nodes, queryFilterEnabled, queryGroup]);

  const selectedNode = useMemo(
    () => (selectedNodeId ? (nodes.find((n) => n.id === selectedNodeId) ?? null) : null),
    [nodes, selectedNodeId],
  );

  const { healthyCount, degradedCount, avgP99 } = useMemo(() => {
    let healthy = 0;
    let degraded = 0;
    let sumP99 = 0;
    const source = filteredNodes.length > 0 ? filteredNodes : nodes;
    for (const n of source) {
      if (n.status === '健康') healthy++;
      else if (n.status === '降级') degraded++;
      sumP99 += n.p99Ms;
    }
    return {
      healthyCount: healthy,
      degradedCount: degraded,
      avgP99: source.length ? Number((sumP99 / source.length).toFixed(1)) : 0,
    };
  }, [filteredNodes, nodes]);

  const unreadCount = useMemo(
    () => notifications.reduce((acc, n) => acc + (n.read ? 0 : 1), 0),
    [notifications],
  );

  const updateQuery = useCallback((group: QueryRuleGroup, sql: string) => {
    setQueryGroup(group);
    setQuerySql(sql);
  }, []);

  const editNodeCell = useCallback((rowId: string, colKey: string, nextVal: string) => {
    setNodes((prev) => prev.map((r) => (r.id === rowId ? { ...r, [colKey]: nextVal } : r)));
  }, []);

  const pushNotification = useCallback((item: Omit<NotificationItem, 'id' | 'time' | 'read'>) => {
    setNotifications((prev) => [
      {
        ...item,
        id: `nt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        time: new Date().toLocaleTimeString(),
        read: false,
      },
      ...prev,
    ]);
  }, []);

  const injectFault = useCallback(
    (nodeId: string) => {
      const target = nodes.find((n) => n.id === nodeId);
      setNodes((prev) =>
        prev.map((n) => (n.id === nodeId ? { ...n, status: '降级', p99Ms: 248, cpuPct: 96 } : n)),
      );
      const region = target?.region ?? '亚太-新加坡';
      const cluster = target?.cluster ?? nodeId;
      pushNotification({
        title: `故障注入：${nodeId} (${cluster}) 已降级`,
        message: `${region} 节点 P99 飙升至 248ms / CPU 96%，已同步推送至实时事件流。`,
        category: 'alert',
        tone: 'danger',
        actionLabel: '定位节点',
      });
      setIncidents((prev) => [
        {
          id: `INC-${Date.now().toString().slice(-4)}`,
          nodeId,
          title: `故障注入演练 · ${cluster} 延迟突破 240ms`,
          region,
          severity: 'critical',
          status: 'open',
          time: '刚刚',
          detail: `诊断抽屉手动注入高负载故障（CPU 96% / P99 248ms），等待值班响应。`,
        },
        ...prev,
      ]);
    },
    [nodes, pushNotification],
  );

  const healNode = useCallback(
    (nodeId: string) => {
      setNodes((prev) =>
        prev.map((n) => (n.id === nodeId ? { ...n, status: '健康', p99Ms: 18, cpuPct: 31 } : n)),
      );
      pushNotification({
        title: `${nodeId} 已完成自愈恢复`,
        message: '流量切换至健康副本，P99 延迟回落至 18ms，CPU 恢复至 31%。',
        category: 'system',
        tone: 'success',
      });
    },
    [pushNotification],
  );

  const batchHealNodes = useCallback(
    (nodeIds: string[]) => {
      const idSet = new Set(nodeIds);
      setNodes((prev) =>
        prev.map((n) => (idSet.has(n.id) ? { ...n, status: '健康', p99Ms: 19, cpuPct: 29 } : n)),
      );
      pushNotification({
        title: `批量自愈完成（${nodeIds.length} 台节点）`,
        message: '已对所选节点下发副本重建与弹性限流解除指令。',
        category: 'system',
        tone: 'success',
      });
    },
    [pushNotification],
  );

  const escalateToKanban = useCallback(
    (title: string, description: string, priority: 'urgent' | 'high' | 'medium' = 'urgent') => {
      setKanbanColumns((prev) =>
        prev.map((col, idx) =>
          idx === 0
            ? {
                ...col,
                cards: [
                  {
                    id: `esc-${Date.now()}`,
                    title,
                    description,
                    priority,
                    tags: ['故障升级', '实时联动'],
                  },
                  ...col.cards,
                ],
              }
            : col,
        ),
      );
      setKanbanVersion((v) => v + 1);
      pushNotification({
        title: '已创建应急看板工单',
        message: `「${title}」已自动插入敏捷发布看板「待排期发布」泳道。`,
        category: 'system',
        tone: 'info',
        actionLabel: '查看看板',
      });
    },
    [pushNotification],
  );

  const refreshIncidents = useCallback(async () => {
    await new Promise((r) => setTimeout(r, 420));
    const idx = Math.floor(Math.random() * 50) + 1;
    const nodeId = `NODE-${String(idx).padStart(5, '0')}`;
    setIncidents((prev) => [
      {
        id: `INC-${Date.now().toString().slice(-4)}`,
        nodeId,
        title: `实时边缘巡检同步 · ${nodeId} 突发流量抖动`,
        region: idx % 2 === 0 ? '华东-上海' : '亚太-东京',
        severity: 'warning',
        status: 'open',
        time: new Date().toLocaleTimeString(),
        detail: '下拉刷新拉取到最新遥测事件：自动扩容触发中，可左滑静默或升级看板工单。',
      },
      ...prev,
    ]);
  }, []);

  const actOnIncident = useCallback(
    (id: string, action: 'silence' | 'resolve' | 'escalate') => {
      const target = incidents.find((i) => i.id === id);
      if (action === 'escalate' && target) {
        escalateToKanban(
          `[应急] ${target.title}`,
          `${target.region} · 节点 ${target.nodeId}：${target.detail}`,
          'urgent',
        );
      }
      setIncidents((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          if (action === 'silence') return { ...item, status: 'silenced' };
          if (action === 'resolve') return { ...item, status: 'resolved' };
          return item;
        }),
      );
    },
    [escalateToKanban, incidents],
  );

  const advanceCanary = useCallback(() => {
    setCanaryStep((prev) => {
      const next = Math.min(3, prev + 1);
      const pctMap = [0, 10, 50, 100];
      const nextPct = pctMap[next] ?? 100;
      setCanaryPct(nextPct);
      pushNotification({
        title: `金丝雀灰度推进至 ${nextPct}%`,
        message:
          nextPct === 100
            ? '新版本已完成 100% 全量放量，所有可用区 SLO 达标。'
            : `已平滑切流 ${nextPct}% 线上流量至 v0.4.0 候选集群。`,
        category: 'system',
        tone: 'success',
      });
      return next;
    });
  }, [pushNotification]);

  const rollbackCanary = useCallback(() => {
    setCanaryStep(0);
    setCanaryPct(0);
    pushNotification({
      title: '已执行一键全量回滚',
      message: '灰度流量已秒级切回 0%，全部请求由稳定副本承接。',
      category: 'alert',
      tone: 'warning',
    });
  }, [pushNotification]);

  const executeCopilotAction = useCallback(
    (actionId: string) => {
      const now = new Date().toLocaleTimeString();
      if (actionId === 'diag-top') {
        const bad = nodes.filter((n) => n.status === '降级').slice(0, 3);
        setCopilotMessages((prev) => [
          ...prev,
          {
            id: `cp-res-${Date.now()}`,
            role: 'assistant',
            author: 'Aether Ops Copilot',
            content:
              bad.length > 0
                ? `扫描完成，发现 ${nodes.filter((n) => n.status === '降级').length} 台降级节点。最优先处置：\n${bad
                    .map(
                      (b) =>
                        `• ${b.id} (${b.cluster} / ${b.region}) P99=${b.p99Ms}ms CPU=${b.cpuPct}%`,
                    )
                    .join('\n')}`
                : '当前 10,000 台节点均处于健康运行态，无降级实例。',
            time: now,
            code: bad.length
              ? `aether-cli heal --nodes ${bad.map((b) => b.id).join(',')} --drain-grace 15s`
              : undefined,
            actions: bad.length
              ? [{ id: 'heal-top5', label: '立即执行自愈并同步告警中心', tone: 'success' }]
              : undefined,
          },
        ]);
      } else if (actionId === 'heal-top5') {
        const badIds = nodes
          .filter((n) => n.status === '降级')
          .slice(0, 5)
          .map((n) => n.id);
        if (badIds.length > 0) {
          batchHealNodes(badIds);
        }
        setCopilotMessages((prev) => [
          ...prev,
          {
            id: `cp-heal-${Date.now()}`,
            role: 'system',
            author: 'system',
            content:
              badIds.length > 0
                ? `✓ 已自愈 ${badIds.length} 台降级节点（${badIds.join(', ')}），DataGrid 与通知中心已实时更新`
                : '✓ 当前无需自愈的降级节点',
            time: now,
          },
        ]);
      } else if (actionId === 'rollback-now') {
        rollbackCanary();
        setCopilotMessages((prev) => [
          ...prev,
          {
            id: `cp-rb-${Date.now()}`,
            role: 'system',
            author: 'system',
            content: '✓ 已通过 Copilot 指令将金丝雀灰度回滚至 0%',
            time: now,
          },
        ]);
      }
    },
    [batchHealNodes, nodes, rollbackCanary],
  );

  const sendCopilotPrompt = useCallback(
    (text: string) => {
      const now = new Date().toLocaleTimeString();
      const lower = text.toLowerCase();
      setCopilotMessages((prev) => [
        ...prev,
        { id: `cp-u-${Date.now()}`, role: 'user', author: '值班工程师', content: text, time: now },
      ]);
      if (lower.includes('回滚') || lower.includes('rollback')) {
        setCopilotMessages((prev) => [
          ...prev,
          {
            id: `cp-a-${Date.now() + 1}`,
            role: 'assistant',
            author: 'Aether Ops Copilot',
            content: `当前金丝雀灰度比例为 ${canaryPct}%。确认要立即执行零停机流量回切吗？`,
            time: now,
            actions: [{ id: 'rollback-now', label: '确认一键回滚至 0%', tone: 'danger' }],
          },
        ]);
      } else {
        executeCopilotAction('diag-top');
      }
    },
    [canaryPct, executeCopilotAction],
  );

  const value: AetherStoreValue = {
    nodes,
    filteredNodes,
    queryGroup,
    querySql,
    queryFilterEnabled,
    setQueryFilterEnabled,
    updateQuery,
    editNodeCell,
    selectedNode,
    selectNodeById: setSelectedNodeId,
    injectFault,
    healNode,
    batchHealNodes,
    escalateToKanban,
    kanbanColumns,
    kanbanVersion,
    notifications,
    unreadCount,
    dnd,
    setDnd,
    markNotifRead: (id) =>
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n))),
    markAllNotifRead: () => setNotifications((prev) => prev.map((n) => ({ ...n, read: true }))),
    deleteNotif: (id) => setNotifications((prev) => prev.filter((n) => n.id !== id)),
    incidents,
    refreshIncidents,
    actOnIncident,
    canaryStep,
    canaryPct,
    advanceCanary,
    rollbackCanary,
    copilotMessages,
    sendCopilotPrompt,
    executeCopilotAction,
    healthyCount,
    degradedCount,
    avgP99,
  };

  return <AetherContext.Provider value={value}>{children}</AetherContext.Provider>;
}

export function useAetherStore(): AetherStoreValue {
  const ctx = useContext(AetherContext);
  if (!ctx) throw new Error('useAetherStore must be used inside AetherStoreProvider');
  return ctx;
}
