import { createStore, type Store } from '../store';

export type ApprovalMode = 'and' | 'or';
export type ConditionOp = '>' | '>=' | '<' | '<=' | '==' | '!=';

export interface ApprovalConditionRule {
  field: string;
  op: ConditionOp;
  value: number | string | boolean;
}

export interface ApprovalStageNode {
  id: string;
  title: string;
  type: 'approver' | 'cc';
  mode: ApprovalMode;
  assignees: string[];
  slaHours: number;
  escalateTo?: string;
  /** 可选前置条件：全部满足时该审批节点才被激活（空数组表示始终激活）。 */
  conditions: ApprovalConditionRule[];
}

export interface ApprovalSimInput {
  amount: number;
  department: string;
  category: string;
  urgent: boolean;
  [key: string]: number | string | boolean;
}

export interface ApprovalSimResult {
  activeNodes: ApprovalStageNode[];
  skippedNodeIds: string[];
  totalSlaHours: number;
  ccRecipients: string[];
  matchedDescriptions: string[];
}

export interface ApprovalWorkflowState {
  nodes: ApprovalStageNode[];
  selectedId: string | null;
  simInput: ApprovalSimInput;
  simResult: ApprovalSimResult;
}

export interface ApprovalWorkflowEngine extends Store<ApprovalWorkflowState> {
  selectNode(id: string | null): void;
  addNode(node: Omit<ApprovalStageNode, 'id'>): string;
  updateNode(id: string, patch: Partial<Omit<ApprovalStageNode, 'id'>>): void;
  removeNode(id: string): void;
  moveNode(id: string, direction: -1 | 1): void;
  setSimInput(patch: Partial<ApprovalSimInput>): void;
  exportJson(): string;
}

function evalCondition(rule: ApprovalConditionRule, input: ApprovalSimInput): boolean {
  const actual = input[rule.field];
  switch (rule.op) {
    case '>':
      return Number(actual) > Number(rule.value);
    case '>=':
      return Number(actual) >= Number(rule.value);
    case '<':
      return Number(actual) < Number(rule.value);
    case '<=':
      return Number(actual) <= Number(rule.value);
    case '==':
      return String(actual) === String(rule.value);
    case '!=':
      return String(actual) !== String(rule.value);
    default:
      return false;
  }
}

/** 根据运行时输入（金额 / 部门 / 类别 / 是否加急）推演真实命中的审批链路与 SLA 总时长。 */
export function simulateApprovalFlow(
  nodes: ApprovalStageNode[],
  input: ApprovalSimInput,
): ApprovalSimResult {
  const activeNodes: ApprovalStageNode[] = [];
  const skippedNodeIds: string[] = [];
  const ccSet = new Set<string>();
  const matchedDescriptions: string[] = [];
  let totalSlaHours = 0;

  for (const node of nodes) {
    const matched = node.conditions.every((c) => evalCondition(c, input));
    if (matched) {
      activeNodes.push(node);
      if (node.type === 'cc') {
        for (const p of node.assignees) ccSet.add(p);
      } else {
        totalSlaHours += node.slaHours;
      }
      if (node.conditions.length > 0) {
        matchedDescriptions.push(
          `${node.title}: ${node.conditions.map((c) => `${c.field} ${c.op} ${String(c.value)}`).join(' && ')}`,
        );
      }
    } else {
      skippedNodeIds.push(node.id);
    }
  }

  return {
    activeNodes,
    skippedNodeIds,
    totalSlaHours,
    ccRecipients: [...ccSet],
    matchedDescriptions,
  };
}

/**
 * 纯自研企业多分支条件审批流引擎：
 * 支持会签(AND)/或签(OR)、抄送节点、SLA 超时升级规则、节点增删排序，以及实时路径仿真推演。
 */
export function createApprovalWorkflowEngine(
  initialNodes: ApprovalStageNode[],
  initialSimInput: ApprovalSimInput,
): ApprovalWorkflowEngine {
  let seq = initialNodes.length + 1;
  const store = createStore<ApprovalWorkflowState>({
    nodes: initialNodes,
    selectedId: initialNodes[0]?.id ?? null,
    simInput: initialSimInput,
    simResult: simulateApprovalFlow(initialNodes, initialSimInput),
  });

  const recompute = (nodes: ApprovalStageNode[], simInput: ApprovalSimInput) =>
    simulateApprovalFlow(nodes, simInput);

  return {
    getState: store.getState,
    subscribe: store.subscribe,
    selectNode(id) {
      store.setState((s) => ({ ...s, selectedId: id }));
    },
    addNode(node) {
      const id = `stage-${seq++}`;
      store.setState((s) => {
        const nodes = [...s.nodes, { ...node, id }];
        return { ...s, nodes, selectedId: id, simResult: recompute(nodes, s.simInput) };
      });
      return id;
    },
    updateNode(id, patch) {
      store.setState((s) => {
        const nodes = s.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n));
        return { ...s, nodes, simResult: recompute(nodes, s.simInput) };
      });
    },
    removeNode(id) {
      store.setState((s) => {
        const nodes = s.nodes.filter((n) => n.id !== id);
        return {
          ...s,
          nodes,
          selectedId: s.selectedId === id ? (nodes[0]?.id ?? null) : s.selectedId,
          simResult: recompute(nodes, s.simInput),
        };
      });
    },
    moveNode(id, direction) {
      store.setState((s) => {
        const idx = s.nodes.findIndex((n) => n.id === id);
        const target = idx + direction;
        if (idx < 0 || target < 0 || target >= s.nodes.length) return s;
        const nodes = [...s.nodes];
        const [item] = nodes.splice(idx, 1);
        if (item) nodes.splice(target, 0, item);
        return { ...s, nodes, simResult: recompute(nodes, s.simInput) };
      });
    },
    setSimInput(patch) {
      store.setState((s) => {
        const simInput: ApprovalSimInput = { ...s.simInput };
        for (const [k, v] of Object.entries(patch)) {
          if (v !== undefined) simInput[k] = v;
        }
        return { ...s, simInput, simResult: recompute(s.nodes, simInput) };
      });
    },
    exportJson() {
      return JSON.stringify({ version: '1.0', stages: store.getState().nodes }, null, 2);
    },
  };
}
