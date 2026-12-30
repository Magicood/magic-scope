/**
 * 28 大复杂场景 & 全栈实验室的真实实现源码注册表（Vite 懒加载 `?raw` 直读仓库源文件，零初始包体积增加，永不漂移）。
 * 每个场景均直接关联 React UI、Vue 3 UI、Web Components 原生元素以及 `@magic-scope/core` 无头引擎真实源文件。
 */

export type ImplSourceTab = 'react' | 'vue' | 'wc' | 'core';

export interface ImplSourceLoader {
  /** 仓库内真实文件路径（用于界面展示与定位）。 */
  readonly path: string;
  /** 懒加载真实源文件文本（Vite `?raw`）。 */
  readonly load: () => Promise<{ default: string }>;
  /** 多组件合集文件内的起始定位标记（省略则展示整份单文件源码）。 */
  readonly startMarker?: string;
  /** 多组件合集文件内的结束定位标记（省略则截到下一顶层组件或文件末尾）。 */
  readonly endMarker?: string;
}

export interface ScenarioImplBundle {
  /** 供 `npx @magic-scope/mcp eject` 使用的组件名。 */
  readonly ejectName: string;
  readonly files: Partial<Record<ImplSourceTab, ImplSourceLoader>>;
}

/** 提取文件顶部 import 声明块（保留上下文以便直接阅读和拷贝）。 */
function extractImports(raw: string): string {
  const lines = raw.split('\n');
  let i = 0;
  let inImport = false;
  let lastImportEnd = -1;
  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();
    if (!inImport) {
      if (trimmed.startsWith('import ')) {
        inImport = !trimmed.endsWith(';');
        lastImportEnd = i;
      } else if (
        trimmed === '' ||
        trimmed.startsWith('//') ||
        trimmed.startsWith('/*') ||
        trimmed.startsWith('*')
      ) {
        // 顶部注释或空行跳过
      } else {
        break;
      }
    } else {
      lastImportEnd = i;
      if (trimmed.endsWith(';')) inImport = false;
    }
    i += 1;
  }
  if (lastImportEnd < 0) return '';
  return lines.slice(0, lastImportEnd + 1).join('\n');
}

/** 从多组件合集源文件中精准截取单个组件/引擎区块（附顶部 import 声明，避免 1000+ 行无关代码干扰）。 */
export function sliceSourceFile(raw: string, startMarker?: string, endMarker?: string): string {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!startMarker) return normalized.trim();

  const startIdx = normalized.indexOf(startMarker);
  if (startIdx < 0) return normalized.trim();

  const lineStart = normalized.lastIndexOf('\n', startIdx);
  const blockStart = lineStart >= 0 ? lineStart + 1 : 0;

  let blockEnd = normalized.length;
  if (endMarker) {
    const endIdx = normalized.indexOf(endMarker, startIdx + startMarker.length);
    if (endIdx > startIdx) {
      const endLine = normalized.lastIndexOf('\n', endIdx);
      blockEnd = endLine > blockStart ? endLine : endIdx;
    }
  }

  const imports = extractImports(normalized);
  const body = normalized.slice(blockStart, blockEnd).trim();
  if (!imports || blockStart <= imports.length) return body;
  return `${imports}\n\n${body}`;
}

// 共享多组件文件懒加载器（Vite 自动拆分为独立按需 chunk，主包 0 增量）
const loadReactEnterprise = () =>
  import('../../../packages/react/src/scenarios/EnterpriseModules.tsx?raw');
const loadReactComposite = () =>
  import('../../../packages/react/src/scenarios/CompositeModules.tsx?raw');
const loadReactFeed = () => import('../../../packages/react/src/scenarios/FeedMechanics.tsx?raw');
const loadReactFullstack = () =>
  import('../../../packages/react/src/scenarios/FullstackWidgets.tsx?raw');

const loadVueEnterprise = () =>
  import('../../../packages/vue/src/components/enterpriseScenarios.ts?raw');
const loadVueFeedComposite = () =>
  import('../../../packages/vue/src/components/feedComposite.ts?raw');
const loadVueComposite = () => import('../../../packages/vue/src/components/composite.ts?raw');
const loadVueScenarios = () => import('../../../packages/vue/src/components/scenarios.ts?raw');
const loadVueParity = () => import('../../../packages/vue/src/components/scenariosParity.ts?raw');
const loadVueBatch3 = () => import('../../../packages/vue/src/components/batch3.ts?raw');

const loadWcEnterprise = () =>
  import('../../../packages/wc/src/components/enterpriseScenarios.ts?raw');
const loadWcFeedComposite = () =>
  import('../../../packages/wc/src/components/feedComposite.ts?raw');
const loadWcComposite = () => import('../../../packages/wc/src/components/composite.ts?raw');
const loadWcScenarios = () => import('../../../packages/wc/src/components/scenarios.ts?raw');
const loadWcParity = () => import('../../../packages/wc/src/components/scenariosParity.ts?raw');
const loadWcBatch3 = () => import('../../../packages/wc/src/components/batch3.ts?raw');

const loadCoreFeed = () => import('../../../packages/core/src/scenarios/feedMechanics.ts?raw');
const loadCoreComposite = () =>
  import('../../../packages/core/src/scenarios/compositeWidgets.ts?raw');

export const SCENARIO_IMPL_REGISTRY: Record<string, ScenarioImplBundle> = {
  entform: {
    ejectName: 'EnterpriseForm',
    files: {
      react: {
        path: 'packages/react/src/scenarios/EnterpriseModules.tsx',
        load: loadReactEnterprise,
        startMarker: '// —— 1. EnterpriseForm',
        endMarker: '// —— 2. EnterpriseTable',
      },
      vue: {
        path: 'packages/vue/src/components/enterpriseScenarios.ts',
        load: loadVueEnterprise,
        startMarker: 'export const EnterpriseForm = defineComponent',
        endMarker: 'export const EnterpriseTable = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/enterpriseScenarios.ts',
        load: loadWcEnterprise,
        startMarker: 'export class MsEnterpriseFormElement',
        endMarker: 'export class MsEnterpriseTableElement',
      },
      core: {
        path: 'packages/core/src/scenarios/enterpriseForm.ts',
        load: () => import('../../../packages/core/src/scenarios/enterpriseForm.ts?raw'),
      },
    },
  },

  enttable: {
    ejectName: 'EnterpriseTable',
    files: {
      react: {
        path: 'packages/react/src/scenarios/EnterpriseModules.tsx',
        load: loadReactEnterprise,
        startMarker: '// —— 2. EnterpriseTable',
        endMarker: '// —— 3. ApprovalWorkflow',
      },
      vue: {
        path: 'packages/vue/src/components/enterpriseScenarios.ts',
        load: loadVueEnterprise,
        startMarker: 'export const EnterpriseTable = defineComponent',
        endMarker: 'export const ApprovalWorkflow = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/enterpriseScenarios.ts',
        load: loadWcEnterprise,
        startMarker: 'export class MsEnterpriseTableElement',
        endMarker: 'export class MsApprovalWorkflowElement',
      },
      core: {
        path: 'packages/core/src/scenarios/enterpriseTable.ts',
        load: () => import('../../../packages/core/src/scenarios/enterpriseTable.ts?raw'),
      },
    },
  },

  approval: {
    ejectName: 'ApprovalWorkflow',
    files: {
      react: {
        path: 'packages/react/src/scenarios/EnterpriseModules.tsx',
        load: loadReactEnterprise,
        startMarker: '// —— 3. ApprovalWorkflow',
        endMarker: '// —— 4. PermissionMatrix',
      },
      vue: {
        path: 'packages/vue/src/components/enterpriseScenarios.ts',
        load: loadVueEnterprise,
        startMarker: 'export const ApprovalWorkflow = defineComponent',
        endMarker: 'export const PermissionMatrix = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/enterpriseScenarios.ts',
        load: loadWcEnterprise,
        startMarker: 'export class MsApprovalWorkflowElement',
        endMarker: 'export class MsPermissionMatrixElement',
      },
      core: {
        path: 'packages/core/src/scenarios/approvalWorkflow.ts',
        load: () => import('../../../packages/core/src/scenarios/approvalWorkflow.ts?raw'),
      },
    },
  },

  rbac: {
    ejectName: 'PermissionMatrix',
    files: {
      react: {
        path: 'packages/react/src/scenarios/EnterpriseModules.tsx',
        load: loadReactEnterprise,
        startMarker: '// —— 4. PermissionMatrix',
        endMarker: '// —— 5. ImportWizard',
      },
      vue: {
        path: 'packages/vue/src/components/enterpriseScenarios.ts',
        load: loadVueEnterprise,
        startMarker: 'export const PermissionMatrix = defineComponent',
        endMarker: 'export const ImportWizard = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/enterpriseScenarios.ts',
        load: loadWcEnterprise,
        startMarker: 'export class MsPermissionMatrixElement',
        endMarker: 'export class MsImportWizardElement',
      },
      core: {
        path: 'packages/core/src/scenarios/permissionMatrix.ts',
        load: () => import('../../../packages/core/src/scenarios/permissionMatrix.ts?raw'),
      },
    },
  },

  importwiz: {
    ejectName: 'ImportWizard',
    files: {
      react: {
        path: 'packages/react/src/scenarios/EnterpriseModules.tsx',
        load: loadReactEnterprise,
        startMarker: '// —— 5. ImportWizard',
        endMarker: '// —— 6. AuditTrail',
      },
      vue: {
        path: 'packages/vue/src/components/enterpriseScenarios.ts',
        load: loadVueEnterprise,
        startMarker: 'export const ImportWizard = defineComponent',
        endMarker: 'export const AuditTrail = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/enterpriseScenarios.ts',
        load: loadWcEnterprise,
        startMarker: 'export class MsImportWizardElement',
        endMarker: 'export class MsAuditTrailElement',
      },
      core: {
        path: 'packages/core/src/scenarios/importWizard.ts',
        load: () => import('../../../packages/core/src/scenarios/importWizard.ts?raw'),
      },
    },
  },

  audit: {
    ejectName: 'AuditTrail',
    files: {
      react: {
        path: 'packages/react/src/scenarios/EnterpriseModules.tsx',
        load: loadReactEnterprise,
        startMarker: '// —— 6. AuditTrail',
      },
      vue: {
        path: 'packages/vue/src/components/enterpriseScenarios.ts',
        load: loadVueEnterprise,
        startMarker: 'export const AuditTrail = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/enterpriseScenarios.ts',
        load: loadWcEnterprise,
        startMarker: 'export class MsAuditTrailElement',
        endMarker: 'export function registerEnterpriseScenarioElements',
      },
      core: {
        path: 'packages/core/src/scenarios/auditTrail.ts',
        load: () => import('../../../packages/core/src/scenarios/auditTrail.ts?raw'),
      },
    },
  },

  datagrid: {
    ejectName: 'DataGrid',
    files: {
      react: {
        path: 'packages/react/src/scenarios/DataGrid.tsx',
        load: () => import('../../../packages/react/src/scenarios/DataGrid.tsx?raw'),
      },
      vue: {
        path: 'packages/vue/src/components/scenarios.ts',
        load: loadVueScenarios,
        startMarker: 'export const DataGrid = defineComponent',
        endMarker: 'export const KanbanBoard = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/scenarios.ts',
        load: loadWcScenarios,
        startMarker: 'export class MsDataGridElement',
        endMarker: 'export function registerScenarioElements',
      },
      core: {
        path: 'packages/core/src/scenarios/dataGrid.ts',
        load: () => import('../../../packages/core/src/scenarios/dataGrid.ts?raw'),
      },
    },
  },

  pullrefresh: {
    ejectName: 'PullToRefresh',
    files: {
      react: {
        path: 'packages/react/src/scenarios/FeedMechanics.tsx',
        load: loadReactFeed,
        startMarker: 'export interface PullToRefreshProps',
        endMarker: 'export interface InfiniteScrollProps',
      },
      vue: {
        path: 'packages/vue/src/components/feedComposite.ts',
        load: loadVueFeedComposite,
        startMarker: 'export const PullToRefresh = defineComponent',
        endMarker: 'export const InfiniteScroll = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/feedComposite.ts',
        load: loadWcFeedComposite,
        startMarker: 'export class MsPullToRefreshElement',
        endMarker: 'export class MsInfiniteScrollElement',
      },
      core: {
        path: 'packages/core/src/scenarios/feedMechanics.ts',
        load: loadCoreFeed,
      },
    },
  },

  infinitescroll: {
    ejectName: 'InfiniteScroll',
    files: {
      react: {
        path: 'packages/react/src/scenarios/FeedMechanics.tsx',
        load: loadReactFeed,
        startMarker: 'export interface InfiniteScrollProps',
        endMarker: 'export interface SwipeActionProps',
      },
      vue: {
        path: 'packages/vue/src/components/feedComposite.ts',
        load: loadVueFeedComposite,
        startMarker: 'export const InfiniteScroll = defineComponent',
        endMarker: 'export const SwipeAction = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/feedComposite.ts',
        load: loadWcFeedComposite,
        startMarker: 'export class MsInfiniteScrollElement',
        endMarker: 'export class MsSwipeActionElement',
      },
      core: {
        path: 'packages/core/src/scenarios/feedMechanics.ts',
        load: loadCoreFeed,
      },
    },
  },

  swipeaction: {
    ejectName: 'SwipeAction',
    files: {
      react: {
        path: 'packages/react/src/scenarios/FeedMechanics.tsx',
        load: loadReactFeed,
        startMarker: 'export interface SwipeActionProps',
        endMarker: 'export interface MasonryProps',
      },
      vue: {
        path: 'packages/vue/src/components/feedComposite.ts',
        load: loadVueFeedComposite,
        startMarker: 'export const SwipeAction = defineComponent',
        endMarker: 'export const Masonry = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/feedComposite.ts',
        load: loadWcFeedComposite,
        startMarker: 'export class MsSwipeActionElement',
        endMarker: 'export class MsMasonryElement',
      },
      core: {
        path: 'packages/core/src/scenarios/feedMechanics.ts',
        load: loadCoreFeed,
      },
    },
  },

  masonry: {
    ejectName: 'Masonry',
    files: {
      react: {
        path: 'packages/react/src/scenarios/FeedMechanics.tsx',
        load: loadReactFeed,
        startMarker: 'export interface MasonryProps',
      },
      vue: {
        path: 'packages/vue/src/components/feedComposite.ts',
        load: loadVueFeedComposite,
        startMarker: 'export const Masonry = defineComponent',
        endMarker: 'export const NotificationCenter = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/feedComposite.ts',
        load: loadWcFeedComposite,
        startMarker: 'export class MsMasonryElement',
        endMarker: 'export class MsNotificationCenterElement',
      },
      core: {
        path: 'packages/core/src/scenarios/feedMechanics.ts',
        load: loadCoreFeed,
      },
    },
  },

  notifications: {
    ejectName: 'NotificationCenter',
    files: {
      react: {
        path: 'packages/react/src/scenarios/CompositeModules.tsx',
        load: loadReactComposite,
        startMarker: 'export interface NotificationCenterProps',
        endMarker: 'export interface ChatThreadProps',
      },
      vue: {
        path: 'packages/vue/src/components/feedComposite.ts',
        load: loadVueFeedComposite,
        startMarker: 'export const NotificationCenter = defineComponent',
        endMarker: 'export const ChatThread = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/feedComposite.ts',
        load: loadWcFeedComposite,
        startMarker: 'export class MsNotificationCenterElement',
        endMarker: 'export class MsChatThreadElement',
      },
      core: {
        path: 'packages/core/src/scenarios/compositeWidgets.ts',
        load: loadCoreComposite,
      },
    },
  },

  chat: {
    ejectName: 'ChatThread',
    files: {
      react: {
        path: 'packages/react/src/scenarios/CompositeModules.tsx',
        load: loadReactComposite,
        startMarker: 'export interface ChatThreadProps',
        endMarker: 'export interface ProFilterBarProps',
      },
      vue: {
        path: 'packages/vue/src/components/feedComposite.ts',
        load: loadVueFeedComposite,
        startMarker: 'export const ChatThread = defineComponent',
        endMarker: 'export const ProFilterBar = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/feedComposite.ts',
        load: loadWcFeedComposite,
        startMarker: 'export class MsChatThreadElement',
        endMarker: 'export class MsProFilterBarElement',
      },
      core: {
        path: 'packages/core/src/scenarios/compositeWidgets.ts',
        load: loadCoreComposite,
      },
    },
  },

  filterbar: {
    ejectName: 'ProFilterBar',
    files: {
      react: {
        path: 'packages/react/src/scenarios/CompositeModules.tsx',
        load: loadReactComposite,
        startMarker: 'export interface ProFilterBarProps',
        endMarker: 'export interface OrgChartProps',
      },
      vue: {
        path: 'packages/vue/src/components/feedComposite.ts',
        load: loadVueFeedComposite,
        startMarker: 'export const ProFilterBar = defineComponent',
        endMarker: 'export const OrgChart = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/feedComposite.ts',
        load: loadWcFeedComposite,
        startMarker: 'export class MsProFilterBarElement',
        endMarker: 'export class MsOrgChartElement',
      },
      core: {
        path: 'packages/core/src/scenarios/compositeWidgets.ts',
        load: loadCoreComposite,
      },
    },
  },

  orgchart: {
    ejectName: 'OrgChart',
    files: {
      react: {
        path: 'packages/react/src/scenarios/CompositeModules.tsx',
        load: loadReactComposite,
        startMarker: 'export interface OrgChartProps',
      },
      vue: {
        path: 'packages/vue/src/components/feedComposite.ts',
        load: loadVueFeedComposite,
        startMarker: 'export const OrgChart = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/feedComposite.ts',
        load: loadWcFeedComposite,
        startMarker: 'export class MsOrgChartElement',
        endMarker: 'export function registerFeedCompositeElements',
      },
      core: {
        path: 'packages/core/src/scenarios/compositeWidgets.ts',
        load: loadCoreComposite,
      },
    },
  },

  kanban: {
    ejectName: 'KanbanBoard',
    files: {
      react: {
        path: 'packages/react/src/scenarios/KanbanBoard.tsx',
        load: () => import('../../../packages/react/src/scenarios/KanbanBoard.tsx?raw'),
      },
      vue: {
        path: 'packages/vue/src/components/scenarios.ts',
        load: loadVueScenarios,
        startMarker: 'export const KanbanBoard = defineComponent',
        endMarker: 'export const FlowCanvas = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/scenarios.ts',
        load: loadWcScenarios,
        startMarker: 'export class MsKanbanBoardElement',
        endMarker: 'export class MsDataGridElement',
      },
      core: {
        path: 'packages/core/src/scenarios/kanban.ts',
        load: () => import('../../../packages/core/src/scenarios/kanban.ts?raw'),
      },
    },
  },

  flow: {
    ejectName: 'FlowCanvas',
    files: {
      react: {
        path: 'packages/react/src/scenarios/FlowCanvas.tsx',
        load: () => import('../../../packages/react/src/scenarios/FlowCanvas.tsx?raw'),
      },
      vue: {
        path: 'packages/vue/src/components/scenarios.ts',
        load: loadVueScenarios,
        startMarker: 'export const FlowCanvas = defineComponent',
        endMarker: 'export const DiffViewer = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/scenariosParity.ts',
        load: loadWcParity,
        startMarker: 'export class MsFlowCanvasElement',
        endMarker: 'export class MsRichTextComposerElement',
      },
      core: {
        path: 'packages/core/src/scenarios/flowCanvas.ts',
        load: () => import('../../../packages/core/src/scenarios/flowCanvas.ts?raw'),
      },
    },
  },

  diff: {
    ejectName: 'DiffViewer',
    files: {
      react: {
        path: 'packages/react/src/scenarios/DiffViewer.tsx',
        load: () => import('../../../packages/react/src/scenarios/DiffViewer.tsx?raw'),
      },
      vue: {
        path: 'packages/vue/src/components/scenarios.ts',
        load: loadVueScenarios,
        startMarker: 'export const DiffViewer = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/scenarios.ts',
        load: loadWcScenarios,
        startMarker: 'export class MsDiffViewerElement',
        endMarker: 'export class MsKanbanBoardElement',
      },
      core: {
        path: 'packages/core/src/scenarios/diff.ts',
        load: () => import('../../../packages/core/src/scenarios/diff.ts?raw'),
      },
    },
  },

  editor: {
    ejectName: 'RichTextComposer',
    files: {
      react: {
        path: 'packages/react/src/scenarios/RichTextComposer.tsx',
        load: () => import('../../../packages/react/src/scenarios/RichTextComposer.tsx?raw'),
      },
      vue: {
        path: 'packages/vue/src/components/composite.ts',
        load: loadVueComposite,
        startMarker: 'export const RichTextComposer = defineComponent',
        endMarker: 'export const QueryBuilder = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/scenariosParity.ts',
        load: loadWcParity,
        startMarker: 'export class MsRichTextComposerElement',
        endMarker: 'export class MsGanttTimelineElement',
      },
      core: {
        path: 'packages/core/src/scenarios/richEditor.ts',
        load: () => import('../../../packages/core/src/scenarios/richEditor.ts?raw'),
      },
    },
  },

  query: {
    ejectName: 'QueryBuilder',
    files: {
      react: {
        path: 'packages/react/src/scenarios/QueryBuilder.tsx',
        load: () => import('../../../packages/react/src/scenarios/QueryBuilder.tsx?raw'),
      },
      vue: {
        path: 'packages/vue/src/components/composite.ts',
        load: loadVueComposite,
        startMarker: 'export const QueryBuilder = defineComponent',
        endMarker: 'export const GanttTimeline = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/composite.ts',
        load: loadWcComposite,
        startMarker: 'export class MsQueryBuilderElement',
        endMarker: 'export function registerCompositeElements',
      },
      core: {
        path: 'packages/core/src/scenarios/queryBuilder.ts',
        load: () => import('../../../packages/core/src/scenarios/queryBuilder.ts?raw'),
      },
    },
  },

  gantt: {
    ejectName: 'GanttTimeline',
    files: {
      react: {
        path: 'packages/react/src/scenarios/GanttTimeline.tsx',
        load: () => import('../../../packages/react/src/scenarios/GanttTimeline.tsx?raw'),
      },
      vue: {
        path: 'packages/vue/src/components/composite.ts',
        load: loadVueComposite,
        startMarker: 'export const GanttTimeline = defineComponent',
        endMarker: 'export const JsonInspector = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/scenariosParity.ts',
        load: loadWcParity,
        startMarker: 'export class MsGanttTimelineElement',
        endMarker: 'export class MsSplitWorkbenchElement',
      },
      core: {
        path: 'packages/core/src/scenarios/gantt.ts',
        load: () => import('../../../packages/core/src/scenarios/gantt.ts?raw'),
      },
    },
  },

  json: {
    ejectName: 'JsonInspector',
    files: {
      react: {
        path: 'packages/react/src/scenarios/JsonInspector.tsx',
        load: () => import('../../../packages/react/src/scenarios/JsonInspector.tsx?raw'),
      },
      vue: {
        path: 'packages/vue/src/components/composite.ts',
        load: loadVueComposite,
        startMarker: 'export const JsonInspector = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/composite.ts',
        load: loadWcComposite,
        startMarker: 'export class MsJsonInspectorElement',
        endMarker: 'export class MsQueryBuilderElement',
      },
      core: {
        path: 'packages/core/src/scenarios/jsonInspector.ts',
        load: () => import('../../../packages/core/src/scenarios/jsonInspector.ts?raw'),
      },
    },
  },

  workbench: {
    ejectName: 'SplitWorkbench',
    files: {
      react: {
        path: 'packages/react/src/scenarios/SplitWorkbench.tsx',
        load: () => import('../../../packages/react/src/scenarios/SplitWorkbench.tsx?raw'),
      },
      vue: {
        path: 'packages/vue/src/components/scenariosParity.ts',
        load: loadVueParity,
        startMarker: 'export const SplitWorkbench = defineComponent',
        endMarker: 'export const ImageCropper = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/scenariosParity.ts',
        load: loadWcParity,
        startMarker: 'export class MsSplitWorkbenchElement',
        endMarker: 'export class MsImageCropperElement',
      },
      core: {
        path: 'packages/core/src/scenarios/workbench.ts',
        load: () => import('../../../packages/core/src/scenarios/workbench.ts?raw'),
      },
    },
  },

  scheduler: {
    ejectName: 'CalendarScheduler',
    files: {
      react: {
        path: 'packages/react/src/scenarios/CalendarScheduler.tsx',
        load: () => import('../../../packages/react/src/scenarios/CalendarScheduler.tsx?raw'),
      },
      vue: {
        path: 'packages/vue/src/components/batch3.ts',
        load: loadVueBatch3,
        startMarker: 'export const CalendarScheduler = defineComponent',
        endMarker: 'export const FormDesigner = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/batch3.ts',
        load: loadWcBatch3,
        startMarker: 'export class MsCalendarSchedulerElement',
        endMarker: 'export class MsFormDesignerElement',
      },
      core: {
        path: 'packages/core/src/scenarios/calendarScheduler.ts',
        load: () => import('../../../packages/core/src/scenarios/calendarScheduler.ts?raw'),
      },
    },
  },

  cropper: {
    ejectName: 'ImageCropper',
    files: {
      react: {
        path: 'packages/react/src/scenarios/ImageCropper.tsx',
        load: () => import('../../../packages/react/src/scenarios/ImageCropper.tsx?raw'),
      },
      vue: {
        path: 'packages/vue/src/components/scenariosParity.ts',
        load: loadVueParity,
        startMarker: 'export const ImageCropper = defineComponent',
        endMarker: 'export const CommandWorkbench = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/scenariosParity.ts',
        load: loadWcParity,
        startMarker: 'export class MsImageCropperElement',
        endMarker: 'export class MsFileUploadManagerElement',
      },
      core: {
        path: 'packages/core/src/scenarios/imageCropper.ts',
        load: () => import('../../../packages/core/src/scenarios/imageCropper.ts?raw'),
      },
    },
  },

  uploader: {
    ejectName: 'FileUploadManager',
    files: {
      react: {
        path: 'packages/react/src/scenarios/FileUploadManager.tsx',
        load: () => import('../../../packages/react/src/scenarios/FileUploadManager.tsx?raw'),
      },
      vue: {
        path: 'packages/vue/src/components/batch3.ts',
        load: loadVueBatch3,
        startMarker: 'export const FileUploadManager = defineComponent',
        endMarker: 'export const RealtimeCollabHub = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/scenariosParity.ts',
        load: loadWcParity,
        startMarker: 'export class MsFileUploadManagerElement',
        endMarker: 'export class MsCommandWorkbenchElement',
      },
      core: {
        path: 'packages/core/src/scenarios/uploadManager.ts',
        load: () => import('../../../packages/core/src/scenarios/uploadManager.ts?raw'),
      },
    },
  },

  formdesigner: {
    ejectName: 'FormDesigner',
    files: {
      react: {
        path: 'packages/react/src/scenarios/FormDesigner.tsx',
        load: () => import('../../../packages/react/src/scenarios/FormDesigner.tsx?raw'),
      },
      vue: {
        path: 'packages/vue/src/components/batch3.ts',
        load: loadVueBatch3,
        startMarker: 'export const FormDesigner = defineComponent',
        endMarker: 'export const FileUploadManager = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/batch3.ts',
        load: loadWcBatch3,
        startMarker: 'export class MsFormDesignerElement',
        endMarker: 'export function registerBatch3Elements',
      },
      core: {
        path: 'packages/core/src/scenarios/formDesigner.ts',
        load: () => import('../../../packages/core/src/scenarios/formDesigner.ts?raw'),
      },
    },
  },

  command: {
    ejectName: 'CommandWorkbench',
    files: {
      react: {
        path: 'packages/react/src/scenarios/CommandWorkbench.tsx',
        load: () => import('../../../packages/react/src/scenarios/CommandWorkbench.tsx?raw'),
      },
      vue: {
        path: 'packages/vue/src/components/scenariosParity.ts',
        load: loadVueParity,
        startMarker: 'export const CommandWorkbench = defineComponent',
      },
      wc: {
        path: 'packages/wc/src/components/scenariosParity.ts',
        load: loadWcParity,
        startMarker: 'export class MsCommandWorkbenchElement',
        endMarker: 'export function registerScenarioParityElements',
      },
      core: {
        path: 'packages/core/src/scenarios/commandWorkbench.ts',
        load: () => import('../../../packages/core/src/scenarios/commandWorkbench.ts?raw'),
      },
    },
  },

  // 全栈实验室 4 个专有组件（upload / forms 直接复用 uploader / formdesigner）
  blueprint: {
    ejectName: 'IntentBlueprintStudio',
    files: {
      react: {
        path: 'packages/react/src/scenarios/FullstackWidgets.tsx',
        load: loadReactFullstack,
        startMarker: 'export function IntentBlueprintStudio',
      },
    },
  },
  mcp: {
    ejectName: 'McpStudioConsole',
    files: {
      react: {
        path: 'packages/react/src/scenarios/FullstackWidgets.tsx',
        load: loadReactFullstack,
        startMarker: 'export function McpStudioConsole',
        endMarker: 'export function IntentBlueprintStudio',
      },
    },
  },
  realtime: {
    ejectName: 'RealtimeCollabHub',
    files: {
      react: {
        path: 'packages/react/src/scenarios/FullstackWidgets.tsx',
        load: loadReactFullstack,
        startMarker: 'export function RealtimeCollabHub',
        endMarker: 'export function ServerDataGrid',
      },
      vue: {
        path: 'packages/vue/src/components/batch3.ts',
        load: loadVueBatch3,
        startMarker: 'export const RealtimeCollabHub = defineComponent',
      },
    },
  },
  grid: {
    ejectName: 'ServerDataGrid',
    files: {
      react: {
        path: 'packages/react/src/scenarios/FullstackWidgets.tsx',
        load: loadReactFullstack,
        startMarker: 'export function ServerDataGrid',
        endMarker: 'export function McpStudioConsole',
      },
    },
  },
};
