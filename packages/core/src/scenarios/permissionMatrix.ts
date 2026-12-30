import { createStore, type Store } from '../store';

export type RbacAction = 'view' | 'create' | 'edit' | 'delete' | 'export' | 'approve';
export type DataScope = 'all' | 'department' | 'self';
export type FieldMaskMode = 'none' | 'partial' | 'hidden';

export interface RbacModuleDef {
  id: string;
  label: string;
  actions: RbacAction[];
  sensitiveFields?: Array<{ key: string; label: string; sample: string }>;
}

export interface RbacRoleDef {
  id: string;
  name: string;
  extendsRoleId?: string;
  dataScope: DataScope;
  /** 显式授予表：`${moduleId}:${action}` */
  grants: string[];
  /** 字段级脱敏表：`${moduleId}.${fieldKey}` -> mode */
  fieldMasks: Record<string, FieldMaskMode>;
}

export interface RoleDiffEntry {
  permission: string;
  inA: boolean;
  inB: boolean;
}

export interface PermissionMatrixState {
  roles: RbacRoleDef[];
  modules: RbacModuleDef[];
  activeRoleId: string;
  compareRoleId: string | null;
}

export interface PermissionMatrixEngine extends Store<PermissionMatrixState> {
  selectRole(roleId: string): void;
  setCompareRole(roleId: string | null): void;
  getEffectiveGrants(roleId: string): Set<string>;
  getInheritedGrants(roleId: string): Set<string>;
  can(roleId: string, moduleId: string, action: RbacAction): boolean;
  toggleGrant(roleId: string, moduleId: string, action: RbacAction): void;
  toggleModuleAll(roleId: string, moduleId: string): void;
  setDataScope(roleId: string, scope: DataScope): void;
  setFieldMask(roleId: string, moduleId: string, fieldKey: string, mode: FieldMaskMode): void;
  diffRoles(roleAId: string, roleBId: string): RoleDiffEntry[];
  exportPolicyJson(): string;
}

/** 根据脱敏策略格式化字段样例值（纯函数，可用于前端展示与策略预览）。 */
export function applyFieldMask(sample: string, mode: FieldMaskMode): string {
  if (mode === 'none') return sample;
  if (mode === 'hidden') return '••••••••';
  if (sample.length <= 4) return `${sample[0] ?? '*'}***`;
  return `${sample.slice(0, 3)}****${sample.slice(-2)}`;
}

/**
 * 纯自研企业 RBAC 权限矩阵与字段级脱敏引擎：
 * 支持角色继承链（防循环引用）、模块×动作级联勾选、双角色权限差异对比、
 * 数据范围（全量/部门/本人）与字段脱敏策略，并一键导出标准策略 JSON。
 */
export function createPermissionMatrixEngine(
  roles: RbacRoleDef[],
  modules: RbacModuleDef[],
): PermissionMatrixEngine {
  const store = createStore<PermissionMatrixState>({
    roles,
    modules,
    activeRoleId: roles[0]?.id ?? '',
    compareRoleId: null,
  });

  const getRole = (id: string) => store.getState().roles.find((r) => r.id === id);

  const getInheritedGrants = (roleId: string): Set<string> => {
    const out = new Set<string>();
    const visited = new Set<string>([roleId]);
    let cur = getRole(roleId)?.extendsRoleId;
    while (cur && !visited.has(cur)) {
      visited.add(cur);
      const parent = getRole(cur);
      if (!parent) break;
      for (const g of parent.grants) out.add(g);
      cur = parent.extendsRoleId;
    }
    return out;
  };

  const getEffectiveGrants = (roleId: string): Set<string> => {
    const out = getInheritedGrants(roleId);
    const role = getRole(roleId);
    if (role) {
      for (const g of role.grants) out.add(g);
    }
    return out;
  };

  return {
    getState: store.getState,
    subscribe: store.subscribe,
    selectRole(roleId) {
      store.setState((s) => ({ ...s, activeRoleId: roleId }));
    },
    setCompareRole(roleId) {
      store.setState((s) => ({ ...s, compareRoleId: roleId }));
    },
    getInheritedGrants,
    getEffectiveGrants,
    can(roleId, moduleId, action) {
      return getEffectiveGrants(roleId).has(`${moduleId}:${action}`);
    },
    toggleGrant(roleId, moduleId, action) {
      const key = `${moduleId}:${action}`;
      store.setState((s) => ({
        ...s,
        roles: s.roles.map((r) => {
          if (r.id !== roleId) return r;
          const exists = r.grants.includes(key);
          return {
            ...r,
            grants: exists ? r.grants.filter((g) => g !== key) : [...r.grants, key],
          };
        }),
      }));
    },
    toggleModuleAll(roleId, moduleId) {
      const mod = store.getState().modules.find((m) => m.id === moduleId);
      if (!mod) return;
      const keys = mod.actions.map((a) => `${moduleId}:${a}`);
      store.setState((s) => ({
        ...s,
        roles: s.roles.map((r) => {
          if (r.id !== roleId) return r;
          const allChecked = keys.every((k) => r.grants.includes(k));
          const rest = r.grants.filter((g) => !keys.includes(g));
          return { ...r, grants: allChecked ? rest : [...rest, ...keys] };
        }),
      }));
    },
    setDataScope(roleId, scope) {
      store.setState((s) => ({
        ...s,
        roles: s.roles.map((r) => (r.id === roleId ? { ...r, dataScope: scope } : r)),
      }));
    },
    setFieldMask(roleId, moduleId, fieldKey, mode) {
      const key = `${moduleId}.${fieldKey}`;
      store.setState((s) => ({
        ...s,
        roles: s.roles.map((r) =>
          r.id === roleId ? { ...r, fieldMasks: { ...r.fieldMasks, [key]: mode } } : r,
        ),
      }));
    },
    diffRoles(roleAId, roleBId) {
      const setA = getEffectiveGrants(roleAId);
      const setB = getEffectiveGrants(roleBId);
      const all = [...new Set([...setA, ...setB])].sort();
      return all
        .filter((perm) => setA.has(perm) !== setB.has(perm))
        .map((permission) => ({
          permission,
          inA: setA.has(permission),
          inB: setB.has(permission),
        }));
    },
    exportPolicyJson() {
      const s = store.getState();
      return JSON.stringify(
        {
          roles: s.roles.map((r) => ({
            id: r.id,
            name: r.name,
            extends: r.extendsRoleId ?? null,
            dataScope: r.dataScope,
            effectiveGrants: [...getEffectiveGrants(r.id)].sort(),
            fieldMasks: r.fieldMasks,
          })),
        },
        null,
        2,
      );
    },
  };
}
