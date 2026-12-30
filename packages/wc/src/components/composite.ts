import {
  type DeviceTelemetrySnapshot,
  decryptAesGcm,
  encryptAesGcm,
  readDeviceTelemetry,
} from '@magic-scope/browser';
import {
  compileGroupToSql,
  evaluateQueryGroup,
  flattenJsonTree,
  getOperatorsForField,
  type QueryFieldDef,
  type QueryNode,
  type QueryOperator,
  type QueryRuleGroup,
  updateQueryTree,
} from '@magic-scope/core';
import { defineElement, hEl, MsElement } from '../base';

export class MsDeviceTelemetryElement extends MsElement {
  private _snap: DeviceTelemetrySnapshot | null = null;

  override connectedCallback(): void {
    super.connectedCallback();
    void readDeviceTelemetry().then((res) => {
      this._snap = res;
      if (this.isConnected) this.render();
    });
  }

  protected render(): void {
    const s = this._snap;
    const grid = hEl('div', { class: 'ms-telemetry__grid' }, [
      hEl('div', { class: 'ms-telemetry__tile' }, [
        hEl('span', { class: 'ms-telemetry__label' }, '网络状态'),
        hEl('span', { class: 'ms-telemetry__value' }, s ? (s.online ? '在线' : '离线') : '探测中…'),
      ]),
      hEl('div', { class: 'ms-telemetry__tile' }, [
        hEl('span', { class: 'ms-telemetry__label' }, 'CPU 核心'),
        hEl('span', { class: 'ms-telemetry__value' }, `${s?.cpuCores ?? '-'} 核`),
      ]),
    ]);
    this.replaceChildren(
      hEl('section', { class: 'ms-telemetry' }, [
        hEl('div', { class: 'ms-browser-head' }, [
          hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-device-telemetry> 设备遥测'),
        ]),
        grid,
      ]),
    );
  }
}

export class MsCryptoVaultElement extends MsElement {
  private _plain = 'magic-scope Web Component 加密';
  private _pass = 'aurora-wc-key';
  private _cipher = '';
  private _decoded = '';

  protected render(): void {
    const plainInput = hEl('input', {
      type: 'text',
      class: 'ms-browser-input',
      value: this._plain,
    }) as HTMLInputElement;
    plainInput.addEventListener('input', () => {
      this._plain = plainInput.value;
    });
    const encBtn = hEl(
      'button',
      { type: 'button', class: 'ms-browser-btn ms-browser-btn--primary' },
      'AES-256-GCM 加密',
    );
    encBtn.addEventListener('click', async () => {
      this._cipher = await encryptAesGcm(this._plain, this._pass);
      this._decoded = '';
      this.render();
    });
    const decBtn = hEl(
      'button',
      { type: 'button', class: 'ms-browser-btn', disabled: !this._cipher },
      '解密校验',
    );
    decBtn.addEventListener('click', async () => {
      this._decoded = await decryptAesGcm(this._cipher, this._pass);
      this.render();
    });

    const kids: HTMLElement[] = [
      hEl('div', { class: 'ms-browser-head' }, [
        hEl('h3', { class: 'ms-browser-title' }, '原生 <ms-crypto-vault> 加密保险箱'),
      ]),
      plainInput,
      hEl('div', { class: 'ms-eyedropper__actions' }, [encBtn, decBtn]),
    ];
    if (this._cipher)
      kids.push(hEl('div', { class: 'ms-crypto-vault__output' }, `密文: ${this._cipher}`));
    if (this._decoded)
      kids.push(hEl('div', { class: 'ms-crypto-vault__output' }, `解密: ${this._decoded}`));
    this.replaceChildren(hEl('section', { class: 'ms-crypto-vault' }, kids));
  }
}

export class MsJsonInspectorElement extends MsElement {
  static observedAttributes = ['data'];
  private _query = '';
  private _expanded = new Set<string>(['$', '$.theme', '$.packages']);
  private _copied = '';

  protected render(): void {
    const data = this.json<unknown>('data', { library: 'magic-scope', version: '0.3.0' });
    const { rows } = flattenJsonTree(data, this._expanded, this._query);

    const search = hEl('input', {
      type: 'search',
      class: 'ms-json__search',
      value: this._query,
      placeholder: '按 Key 或 Value 检索 JSON…',
    }) as HTMLInputElement;
    search.addEventListener('change', () => {
      this._query = search.value;
      this.render();
    });

    const expandAllBtn = hEl('button', { type: 'button', class: 'ms-json__btn' }, '全部展开');
    expandAllBtn.addEventListener('click', () => {
      const all = new Set<string>(['$']);
      const walk = (v: unknown, p: string) => {
        if (Array.isArray(v)) {
          all.add(p);
          v.forEach((it, idx) => {
            walk(it, `${p}[${idx}]`);
          });
        } else if (v && typeof v === 'object') {
          all.add(p);
          for (const [k, val] of Object.entries(v)) walk(val, `${p}.${k}`);
        }
      };
      walk(data, '$');
      this._expanded = all;
      this.render();
    });

    const collapseBtn = hEl('button', { type: 'button', class: 'ms-json__btn' }, '折叠');
    collapseBtn.addEventListener('click', () => {
      this._expanded = new Set(['$']);
      this.render();
    });

    const tree = hEl('div', { class: 'ms-json__tree' });
    for (const r of rows) {
      const isOpen = this._expanded.has(r.path);
      const displayVal =
        r.type === 'object'
          ? `{${r.childCount} keys}`
          : r.type === 'array'
            ? `[${r.childCount} items]`
            : r.type === 'string'
              ? JSON.stringify(r.value)
              : String(r.value);
      const toggle = r.expandable
        ? hEl('button', { type: 'button', class: 'ms-json__toggle' }, isOpen ? '▾' : '▸')
        : hEl('span', { class: 'ms-json__toggle' }, ' ');
      if (r.expandable) {
        toggle.addEventListener('click', () => {
          if (this._expanded.has(r.path)) this._expanded.delete(r.path);
          else this._expanded.add(r.path);
          this.render();
        });
      }
      const pathBtn = hEl(
        'button',
        { type: 'button', class: 'ms-json__path-btn' },
        this._copied === r.path ? '已复制 ✓' : r.path,
      );
      pathBtn.addEventListener('click', () => {
        void navigator.clipboard?.writeText(r.path);
        this._copied = r.path;
        this.render();
        setTimeout(() => {
          if (this._copied === r.path) {
            this._copied = '';
            if (this.isConnected) this.render();
          }
        }, 1000);
      });
      tree.appendChild(
        hEl(
          'div',
          {
            class: 'ms-json__row',
            'data-matched': r.matched ? '' : null,
            style: `padding-inline-start:${0.6 + r.depth * 1.15}rem`,
          },
          [
            hEl('div', { class: 'ms-json__main' }, [
              toggle,
              hEl('span', { class: 'ms-json__key' }, `${r.keyName}:`),
              hEl(
                'span',
                { class: r.expandable ? 'ms-json__summary' : `ms-json__val--${r.type}` },
                displayVal,
              ),
            ]),
            pathBtn,
          ],
        ),
      );
    }

    this.replaceChildren(
      hEl('section', { class: 'ms-json' }, [
        hEl('div', { class: 'ms-json__bar' }, [
          search,
          hEl('div', { class: 'ms-json__tools' }, [expandAllBtn, collapseBtn]),
        ]),
        tree,
      ]),
    );
  }
}

const WC_QUERY_SAMPLES = [
  {
    name: '核心网关-SH (上海 / 健康 / 18ms)',
    service: '核心网关-SH',
    region: '华东-上海',
    status: '健康',
    p99Ms: 18,
  },
  {
    name: '令牌引擎-BJ (北京 / 健康 / 32ms)',
    service: '令牌引擎-BJ',
    region: '华北-北京',
    status: '健康',
    p99Ms: 32,
  },
  {
    name: '实时信令-SZ (深圳 / 波动 / 96ms)',
    service: '实时信令-SZ',
    region: '华南-深圳',
    status: '波动',
    p99Ms: 96,
  },
  {
    name: '边缘缓存-SG (新加坡 / 健康 / 112ms)',
    service: '边缘缓存-SG',
    region: '亚太-新加坡',
    status: '健康',
    p99Ms: 112,
  },
];

export class MsQueryBuilderElement extends MsElement {
  static observedAttributes = ['fields', 'group'];
  private _group: QueryRuleGroup | null = null;

  private _renderGroup(g: QueryRuleGroup, fields: QueryFieldDef[], isRoot: boolean): HTMLElement {
    const combBtn = hEl('button', { type: 'button', class: 'ms-query__comb' }, g.combinator);
    combBtn.addEventListener('click', () => {
      if (!this._group) return;
      this._group = updateQueryTree(this._group, g.id, (n) =>
        n.kind === 'group' ? { ...n, combinator: n.combinator === 'AND' ? 'OR' : 'AND' } : n,
      );
      this.render();
    });

    const addRuleBtn = hEl('button', { type: 'button', class: 'ms-query__btn' }, '+ 条件');
    addRuleBtn.addEventListener('click', () => {
      const f0 = fields[0];
      if (!this._group || !f0) return;
      this._group = updateQueryTree(this._group, g.id, (n) =>
        n.kind === 'group'
          ? {
              ...n,
              children: [
                ...n.children,
                {
                  kind: 'rule',
                  id: `wr-${Date.now()}`,
                  field: f0.key,
                  operator: getOperatorsForField(f0.type)[0]?.value ?? 'equals',
                  value: f0.options?.[0] ?? '',
                },
              ],
            }
          : n,
      );
      this.render();
    });

    const addSubBtn = hEl('button', { type: 'button', class: 'ms-query__btn' }, '+ 子条件组');
    addSubBtn.addEventListener('click', () => {
      if (!this._group) return;
      this._group = updateQueryTree(this._group, g.id, (n) =>
        n.kind === 'group'
          ? {
              ...n,
              children: [
                ...n.children,
                {
                  kind: 'group',
                  id: `wg-${Date.now()}`,
                  combinator: g.combinator === 'AND' ? 'OR' : 'AND',
                  children: [],
                },
              ],
            }
          : n,
      );
      this.render();
    });

    const actions = [addRuleBtn, addSubBtn];
    if (!isRoot) {
      const rmGrp = hEl('button', { type: 'button', class: 'ms-query__btn' }, '移除组');
      rmGrp.addEventListener('click', () => {
        if (!this._group) return;
        this._group = updateQueryTree(this._group, g.id, () => null);
        this.render();
      });
      actions.push(rmGrp);
    }

    const box = hEl(
      'div',
      { class: `ms-query__group${g.combinator === 'OR' ? ' ms-query__group--or' : ''}` },
      [
        hEl('div', { class: 'ms-query__group-head' }, [
          combBtn,
          hEl('div', { class: 'ms-query__actions' }, actions),
        ]),
      ],
    );

    for (const child of g.children as readonly QueryNode[]) {
      if (child.kind === 'group') {
        box.appendChild(this._renderGroup(child, fields, false));
        continue;
      }
      const fDef = fields.find((f) => f.key === child.field) ?? fields[0];
      const ops = getOperatorsForField(fDef?.type ?? 'string');

      const fSel = hEl('ms-select', {
        size: 'sm',
        class: 'ms-query__select',
        value: child.field,
        options: JSON.stringify(fields.map((f) => ({ value: f.key, label: f.label }))),
      });
      fSel.addEventListener('ms-change', (e: Event) => {
        if (!this._group) return;
        const nextVal = (e as CustomEvent<{ value: string }>).detail.value;
        const nf = fields.find((f) => f.key === nextVal);
        this._group = updateQueryTree(this._group, child.id, (n) =>
          n.kind === 'rule'
            ? {
                ...n,
                field: nextVal,
                operator: getOperatorsForField(nf?.type ?? 'string')[0]?.value ?? 'equals',
                value: nf?.options?.[0] ?? '',
              }
            : n,
        );
        this.render();
      });

      const oSel = hEl('ms-select', {
        size: 'sm',
        class: 'ms-query__select',
        value: child.operator,
        options: JSON.stringify(ops.map((o) => ({ value: o.value, label: o.label }))),
      });
      oSel.addEventListener('ms-change', (e: Event) => {
        if (!this._group) return;
        const nextOp = (e as CustomEvent<{ value: string }>).detail.value as QueryOperator;
        this._group = updateQueryTree(this._group, child.id, (n) =>
          n.kind === 'rule' ? { ...n, operator: nextOp } : n,
        );
        this.render();
      });

      let valCtrl: HTMLElement;
      if (fDef?.type === 'enum' && fDef.options) {
        const vSel = hEl('ms-select', {
          size: 'sm',
          class: 'ms-query__select',
          value: child.value,
          options: JSON.stringify(fDef.options.map((opt) => ({ value: opt, label: opt }))),
        });
        vSel.addEventListener('ms-change', (e: Event) => {
          if (!this._group) return;
          const nextV = (e as CustomEvent<{ value: string }>).detail.value;
          this._group = updateQueryTree(this._group, child.id, (n) =>
            n.kind === 'rule' ? { ...n, value: nextV } : n,
          );
          this.render();
        });
        valCtrl = vSel;
      } else {
        const vInp = hEl('input', {
          type: fDef?.type === 'number' ? 'number' : 'text',
          class: 'ms-query__input',
          value: child.value,
        }) as HTMLInputElement;
        vInp.addEventListener('change', () => {
          if (!this._group) return;
          this._group = updateQueryTree(this._group, child.id, (n) =>
            n.kind === 'rule' ? { ...n, value: vInp.value } : n,
          );
          this.render();
        });
        valCtrl = vInp;
      }

      const delBtn = hEl('button', { type: 'button', class: 'ms-query__btn' }, '×');
      delBtn.addEventListener('click', () => {
        if (!this._group) return;
        this._group = updateQueryTree(this._group, child.id, () => null);
        this.render();
      });

      box.appendChild(hEl('div', { class: 'ms-query__rule' }, [fSel, oSel, valCtrl, delBtn]));
    }
    return box;
  }

  protected render(): void {
    const fields = this.json<QueryFieldDef[]>('fields', []);
    if (!this._group) {
      this._group = this.json<QueryRuleGroup>('group', {
        kind: 'group',
        id: 'root',
        combinator: 'AND',
        children: [],
      });
    }
    const sql = compileGroupToSql(this._group, fields);
    const hits = WC_QUERY_SAMPLES.filter((r) =>
      this._group ? evaluateQueryGroup(this._group, r) : true,
    );
    this.replaceChildren(
      hEl('section', { class: 'ms-query' }, [
        this._renderGroup(this._group, fields, true),
        hEl('pre', { class: 'ms-query__sql' }, `SELECT * FROM services WHERE ${sql || '1 = 1'};`),
        hEl('div', { class: 'ms-query__matches' }, [
          hEl(
            'span',
            { class: 'ms-browser-sub' },
            `实时命中 ${hits.length} / ${WC_QUERY_SAMPLES.length} 条：`,
          ),
          ...hits.map((hItem) => hEl('span', { class: 'ms-query__match-chip' }, hItem.name)),
        ]),
      ]),
    );
  }
}

export function registerCompositeElements(): void {
  defineElement('ms-device-telemetry', MsDeviceTelemetryElement);
  defineElement('ms-crypto-vault', MsCryptoVaultElement);
  defineElement('ms-json-inspector', MsJsonInspectorElement);
  defineElement('ms-query-builder', MsQueryBuilderElement);
}
