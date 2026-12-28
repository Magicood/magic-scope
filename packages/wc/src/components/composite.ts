import {
  type DeviceTelemetrySnapshot,
  decryptAesGcm,
  encryptAesGcm,
  readDeviceTelemetry,
} from '@magic-scope/browser';
import {
  compileGroupToSql,
  flattenJsonTree,
  type QueryFieldDef,
  type QueryRuleGroup,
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

  protected render(): void {
    const data = this.json<unknown>('data', { library: 'magic-scope', version: '0.3.0' });
    const { rows } = flattenJsonTree(data, new Set(['$']), this._query);

    const search = hEl('input', {
      type: 'search',
      class: 'ms-json__search',
      value: this._query,
      placeholder: '检索 JSON…',
    }) as HTMLInputElement;
    search.addEventListener('change', () => {
      this._query = search.value;
      this.render();
    });

    const tree = hEl('div', { class: 'ms-json__tree' });
    for (const r of rows) {
      const displayVal =
        r.type === 'object'
          ? `{${r.childCount} keys}`
          : r.type === 'array'
            ? `[${r.childCount} items]`
            : r.type === 'string'
              ? JSON.stringify(r.value)
              : String(r.value);
      tree.appendChild(
        hEl(
          'div',
          {
            class: 'ms-json__row',
            style: `padding-inline-start:${0.7 + r.depth * 1.15}rem`,
          },
          [
            hEl('span', { class: 'ms-json__key' }, `${r.keyName}: `),
            hEl('span', { class: `ms-json__val--${r.type}` }, displayVal),
          ],
        ),
      );
    }

    this.replaceChildren(
      hEl('section', { class: 'ms-json' }, [hEl('div', { class: 'ms-json__bar' }, [search]), tree]),
    );
  }
}

export class MsQueryBuilderElement extends MsElement {
  static observedAttributes = ['fields', 'group'];
  protected render(): void {
    const fields = this.json<QueryFieldDef[]>('fields', []);
    const group = this.json<QueryRuleGroup>('group', {
      kind: 'group',
      id: 'root',
      combinator: 'AND',
      children: [],
    });
    const sql = compileGroupToSql(group, fields);
    this.replaceChildren(
      hEl('section', { class: 'ms-query' }, [
        hEl('pre', { class: 'ms-query__sql' }, `SELECT * FROM services WHERE ${sql || '1 = 1'};`),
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
