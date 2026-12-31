import { getLocale } from '@magic-scope/core';
import { useEffect, useSyncExternalStore } from 'react';

export type LocaleDict = Record<string, string>;

const CJK_RE = /[\u4e00-\u9fff]/;
// 含日文假名或韩文谚文的文本已属于非简体中文翻译态，绝不当作中文源文缓存。
const NON_ZH_SCRIPT_RE = /[\u3040-\u30ff\uac00-\ud7af]/;

// 懒加载 8 套全量展示站语言包（zh-CN 为源文本无需额外加载；其余按需拉取单个 JSON chunk）。
const loaders = import.meta.glob<LocaleDict>('./locales/*.json', {
  import: 'default',
});

const cache = new Map<string, LocaleDict>();
const inflight = new Map<string, Promise<LocaleDict>>();
const listeners = new Set<() => void>();
let version = 0;

function emit(): void {
  version += 1;
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function getVersion(): number {
  return version;
}

function canonicalLocale(locale: string): string {
  return getLocale(locale)?.locale ?? 'zh-CN';
}

/** 预加载指定语言的全量翻译字典（幂等，自动缓存）。 */
export function ensureLocaleCatalog(locale: string): Promise<LocaleDict | undefined> {
  const code = canonicalLocale(locale);
  if (code === 'zh-CN') return Promise.resolve(undefined);
  const hit = cache.get(code);
  if (hit) return Promise.resolve(hit);
  const pending = inflight.get(code);
  if (pending) return pending;

  const key = `./locales/${code}.json`;
  const load = loaders[key];
  if (!load) return Promise.resolve(undefined);

  const p = load()
    .then((dict) => {
      cache.set(code, dict);
      inflight.delete(code);
      emit();
      return dict;
    })
    .catch(() => {
      inflight.delete(code);
      return {};
    });
  inflight.set(code, p);
  return p;
}

/** 同步读取当前已加载的语言字典（未加载完前返回 undefined 并自动触发拉取）。 */
export function useLocaleCatalog(locale: string): LocaleDict | undefined {
  useSyncExternalStore(subscribe, getVersion, getVersion);
  const code = canonicalLocale(locale);

  useEffect(() => {
    if (code !== 'zh-CN' && !cache.has(code)) {
      void ensureLocaleCatalog(code);
    }
  }, [code]);

  if (code === 'zh-CN') return undefined;
  return cache.get(code);
}

const WRAP_RE =
  /^([\s·•—–:：（）()「」【】✦◈⬡✧⚡◎✓✕→←▾▲▼⚙❖◇▦📊🧩👑+\-*]+)?([\s\S]*?)([\s·•—–:：（）()「」【】✓→←▾▲▼…]+)?$/u;

const SPREAD_RE = /^透传原生\s+([\w-]+)\s+属性（className \/ style \/ aria-\* \/ 事件等）。$/;
const COUNT_SUFFIX_RE = /^([\s\S]+?)(\s*[（(]\d+[^)）]*[)）])$/;
const DASH_NUM_RE = /^([\u4e00-\u9fff][\u4e00-\u9fff\s]{1,12})([-–#]\d+[\w-]*)$/;
const SPACE_CODE_RE = /^(选择行|当前颜色|切换到|选择|删除|已复制|已下载|负责人)\s+([#\w./-]+)$/;
const QUOTA_RE =
  /^原生引擎\s*·\s*已用\s*([\d.]+\s*[A-Za-z]+)\s*\/\s*配额\s*([\d.]+\s*[A-Za-z]+)(.*)$/;
const YEAR_MONTH_RE = /^(\d{2})年(\d{1,2}月)$/;
const WAN_CURRENCY_RE = /^¥([\d,.]+)万$/;
const WAN_NUM_RE = /^([\d,.]+)万$/;
const MARKLINE_RE = /^(月度目标线|达标线|目标|阈值)\s+(.+)$/;
const FUNNEL_CONV_RE = /^(上步留存|环比)\s+([\d.]+%)\s*·\s*(累计|总转化)\s+([\d.]+%)$/;
const HASH_ITEM_RE =
  /^(边缘支付节点|极光边缘服务|历史归档记录|历史记录|处理节点|菜单项|面板|新建排程|Vue 3 历史归档)\s*#(\d+)$/;
const CORE_CFG_COUNT_RE = /^(\d+)\s*项核心配置$/;
const LINE_COUNT_RE = /^·\s*(\d+)\s*行$/;
const TOTAL_COUNT_RE = /^共\s*(\d+)\s*(个实例|条记录|项|枚|张|位|件)$/;
const OPTTREE_SUMMARY_RE =
  /^共\s*(\d+)\s*项细粒度配置（其中\s*(\d+)\s*项支持直接传入回调函数），参考 ECharts 树形手册逐层展开。$/;
const FN_ONLY_RE = /^仅看支持函数回调（ƒ\s*(\d+)）$/;
const PARAM_BAR_RE = /^⚙\s*([\w-]+)\s+实时参数配置$/;
const RESEND_RE = /^(\d+)s 后重发$/;
const PWD_STRENGTH_RE = /^密码强度\s+(\d+)\/4$/;
const SAVED_RE = /^·\s*已省\s*¥([\d,.]+)$/;
const FREE_SHIP_RE = /^再凑\s*¥([\d,.]+)\s*即可享顺丰包邮（满\s*¥([\d,.]+)）$/;
const FREE_SHIP_SHORT_RE = /^再凑\s*¥([\d,.]+)\s*享包邮$/;
const ZOOM_BTN_RE = /^(开启|关闭)\s*([\d.]+)×\s*放大$/;
const CHECKOUT_DONE_RE = /^已发起结算：共\s*(\d+)\s*项，实付\s*¥([\d,.]+)$/;
const COUPON_APPLIED_RE = /^已核销\s*(\d+)\s*折优惠券\s*(\S+)$/;
const PAY_SUBMITTED_RE = /^支付指令已提交（渠道：(.+?)\s*·\s*实付\s*¥([\d,.]+)）$/;
const ADDED_CART_RE = /^(已加入购物车|已选支付渠道|演示优惠码请输入)：?\s*(.+)$/;
const PROBE_TRIGGERED_RE = /^已对\s*(.+?)（([^）]+)）触发健康探针检测$/;
const INLINE_EDIT_RE = /^已提交行内编辑：(.+?)\s*=\s*"(.*)"$/;
const FUNNEL_CLICK_RE = /^点击漏斗层：(.+?)（([^）]+)）$/;
const EDIT_HINT_RE = /^(.+?)（(双击编辑|点击查看详情)）$/;
const CART_HEADER_RE = /^购物车清单（(\d+)\s*件商品）$/;
const CART_SEL_PAY_RE = /^已选\s*(\d+)\s*件(?:\s*·\s*已省\s*¥([\d,.]+))?\s*·\s*实付：$/;
const CONFIRM_PAY_RE = /^确认支付\s*¥([\d,.]+)$/;
const VERIFIED_REVIEWS_RE = /^共\s*(\d+)\s*条已购评价$/;
const STAR_NUM_RE = /^(\d+)\s*星$/;
const SPLIT_PCT_RE = /^当前分割：(\d+)%（支持拖拽与方向键）$/;
const DELTA_WEEK_RE = /^([+-]?[\d.]+%)\s*较上周$/;
const GROUP_QPS_RE = /^(\d+)\s*个实例\s*·\s*合计\s*QPS\s*([\d,]+)$/;
const SLA_DETAIL_RE =
  /^SLA\s*可用率：([\d.]+%)\s*·\s*当前吞吐：([\d,]+)\s*req\/s\s*·\s*月度资源成本：¥([\d,]+)$/;
const ZOOM_DESC_RE =
  /^鼠标悬停（或点击）左侧主图即可实时触发\s*([\d.]+)×\s*高清局部放大镜，切换下方\s*SKU\s*同步联动商品视角。$/;

function translateDynamicPattern(dict: LocaleDict, trimmed: string): string | undefined {
  const sp = trimmed.match(SPREAD_RE);
  if (sp?.[1]) {
    const tpl = dict['透传原生 {el} 属性（className / style / aria-* / 事件等）。'];
    if (tpl) return tpl.replace('{el}', sp[1]);
  }
  const qt = trimmed.match(QUOTA_RE);
  if (qt?.[1] && qt[2]) {
    const used = dict['原生引擎 · 已用'] ?? 'Native Engine · Used';
    const quota = dict.配额 ?? 'Quota';
    const tail = qt[3] ? lookupPiece(dict, qt[3]) : '';
    return `${used} ${qt[1]} / ${quota} ${qt[2]}${tail}`;
  }
  const ym = trimmed.match(YEAR_MONTH_RE);
  if (ym?.[1] && ym[2]) {
    const mon = dict[ym[2]];
    if (mon) {
      const tpl = dict['{yy}年{m}'];
      return tpl ? tpl.replace('{yy}', ym[1]).replace('{m}', mon) : `'${ym[1]} ${mon}`;
    }
  }
  const wc = trimmed.match(WAN_CURRENCY_RE);
  if (wc?.[1]) {
    const tpl = dict['¥{v}万'];
    if (tpl) return tpl.replace('{v}', wc[1]);
  }
  const wn = trimmed.match(WAN_NUM_RE);
  if (wn?.[1]) {
    const tpl = dict['{v}万'];
    if (tpl) return tpl.replace('{v}', wn[1]);
  }
  const ml = trimmed.match(MARKLINE_RE);
  if (ml?.[1] && ml[2]) {
    const head = dict[ml[1]];
    if (head) return `${head} ${lookupPiece(dict, ml[2])}`;
  }
  const fc = trimmed.match(FUNNEL_CONV_RE);
  if (fc?.[1] && fc[2] && fc[3] && fc[4]) {
    const a = dict[fc[1]];
    const b = dict[fc[3]];
    if (a && b) return `${a} ${fc[2]} · ${b} ${fc[4]}`;
  }
  const hi = trimmed.match(HASH_ITEM_RE);
  if (hi?.[1] && hi[2]) {
    const head = dict[hi[1]];
    if (head) return `${head} #${hi[2]}`;
  }
  const cc = trimmed.match(CORE_CFG_COUNT_RE);
  if (cc?.[1]) {
    const tpl = dict['{n} 项核心配置'];
    if (tpl) return tpl.replace('{n}', cc[1]);
  }
  const lc = trimmed.match(LINE_COUNT_RE);
  if (lc?.[1]) {
    const tpl = dict['· {n} 行'];
    if (tpl) return tpl.replace('{n}', lc[1]);
  }
  const tc = trimmed.match(TOTAL_COUNT_RE);
  if (tc?.[1] && tc[2]) {
    const tpl = dict[`共 {n} ${tc[2]}`];
    if (tpl) return tpl.replace('{n}', tc[1]);
  }
  const os = trimmed.match(OPTTREE_SUMMARY_RE);
  if (os?.[1] && os[2]) {
    const tpl =
      dict[
        '共 {total} 项细粒度配置（其中 {fn} 项支持直接传入回调函数），参考 ECharts 树形手册逐层展开。'
      ];
    if (tpl) return tpl.replace('{total}', os[1]).replace('{fn}', os[2]);
  }
  const fo = trimmed.match(FN_ONLY_RE);
  if (fo?.[1]) {
    const tpl = dict['仅看支持函数回调（ƒ {n}）'];
    if (tpl) return tpl.replace('{n}', fo[1]);
  }
  const pb = trimmed.match(PARAM_BAR_RE);
  if (pb?.[1]) {
    const tail = dict.实时参数配置;
    if (tail) return `⚙ ${pb[1]} ${tail}`;
  }
  const rs = trimmed.match(RESEND_RE);
  if (rs?.[1]) {
    const tpl = dict['{n}s 后重发'];
    if (tpl) return tpl.replace('{n}', rs[1]);
  }
  const ps = trimmed.match(PWD_STRENGTH_RE);
  if (ps?.[1]) {
    const head = dict.密码强度;
    if (head) return `${head} ${ps[1]}/4`;
  }
  const sv = trimmed.match(SAVED_RE);
  if (sv?.[1]) {
    const tpl = dict['· 已省 ¥{n}'];
    if (tpl) return tpl.replace('{n}', sv[1]);
  }
  const fs = trimmed.match(FREE_SHIP_RE);
  if (fs?.[1] && fs[2]) {
    const tpl = dict['再凑 ¥{a} 即可享顺丰包邮（满 ¥{b}）'];
    if (tpl) return tpl.replace('{a}', fs[1]).replace('{b}', fs[2]);
  }
  const fss = trimmed.match(FREE_SHIP_SHORT_RE);
  if (fss?.[1]) {
    const tpl = dict['再凑 ¥{a} 享包邮'];
    if (tpl) return tpl.replace('{a}', fss[1]);
  }
  const zb = trimmed.match(ZOOM_BTN_RE);
  if (zb?.[1] && zb[2]) {
    const tpl = dict[`${zb[1]} {s}× 放大`];
    if (tpl) return tpl.replace('{s}', zb[2]);
  }
  const cd = trimmed.match(CHECKOUT_DONE_RE);
  if (cd?.[1] && cd[2]) {
    const tpl = dict['已发起结算：共 {n} 项，实付 ¥{total}'];
    if (tpl) return tpl.replace('{n}', cd[1]).replace('{total}', cd[2]);
  }
  const ca = trimmed.match(COUPON_APPLIED_RE);
  if (ca?.[1] && ca[2]) {
    const tpl = dict['已核销 {d} 折优惠券 {code}'];
    if (tpl) return tpl.replace('{d}', ca[1]).replace('{code}', ca[2]);
  }
  const py = trimmed.match(PAY_SUBMITTED_RE);
  if (py?.[1] && py[2]) {
    const tpl = dict['支付指令已提交（渠道：{ch} · 实付 ¥{amt}）'];
    if (tpl) return tpl.replace('{ch}', lookupPiece(dict, py[1])).replace('{amt}', py[2]);
  }
  const ac = trimmed.match(ADDED_CART_RE);
  if (ac?.[1] && ac[2]) {
    const head = dict[ac[1]];
    if (head) return `${head}: ${lookupPiece(dict, ac[2])}`;
  }
  const pt = trimmed.match(PROBE_TRIGGERED_RE);
  if (pt?.[1] && pt[2]) {
    const tpl = dict['已对 {name}（{id}）触发健康探针检测'];
    if (tpl) return tpl.replace('{name}', lookupPiece(dict, pt[1])).replace('{id}', pt[2]);
  }
  const ie = trimmed.match(INLINE_EDIT_RE);
  if (ie?.[1]) {
    const tpl = dict['已提交行内编辑：{field} = "{val}"'];
    if (tpl) return tpl.replace('{field}', ie[1]).replace('{val}', ie[2] ?? '');
  }
  const fl = trimmed.match(FUNNEL_CLICK_RE);
  if (fl?.[1] && fl[2]) {
    const head = dict.点击漏斗层;
    if (head) return `${head}: ${lookupPiece(dict, fl[1])} (${fl[2]})`;
  }
  const eh = trimmed.match(EDIT_HINT_RE);
  if (eh?.[1] && eh[2]) {
    const hint = dict[eh[2]];
    if (hint) return `${lookupPiece(dict, eh[1])} (${hint})`;
  }
  const ch = trimmed.match(CART_HEADER_RE);
  if (ch?.[1]) {
    const tpl = dict['购物车清单（{n} 件商品）'];
    if (tpl) return tpl.replace('{n}', ch[1]);
  }
  const csp = trimmed.match(CART_SEL_PAY_RE);
  if (csp?.[1]) {
    const base = (dict['已选 {n} 件'] ?? 'Selected {n}').replace('{n}', csp[1]);
    const saved = csp[2]
      ? ` ${(dict['· 已省 ¥{n}'] ?? '· Saved ¥{n}').replace('{n}', csp[2])}`
      : '';
    const due = dict['实付：'] ?? 'Total:';
    return `${base}${saved} · ${due}`;
  }
  const cp = trimmed.match(CONFIRM_PAY_RE);
  if (cp?.[1]) {
    const tpl = dict['确认支付 ¥{amt}'];
    if (tpl) return tpl.replace('{amt}', cp[1]);
  }
  const vr = trimmed.match(VERIFIED_REVIEWS_RE);
  if (vr?.[1]) {
    const tpl = dict['共 {n} 条已购评价'];
    if (tpl) return tpl.replace('{n}', vr[1]);
  }
  const sn = trimmed.match(STAR_NUM_RE);
  if (sn?.[1]) {
    const tpl = dict['{n} 星'];
    if (tpl) return tpl.replace('{n}', sn[1]);
  }
  const spct = trimmed.match(SPLIT_PCT_RE);
  if (spct?.[1]) {
    const tpl = dict['当前分割：{n}%（支持拖拽与方向键）'];
    if (tpl) return tpl.replace('{n}', spct[1]);
  }
  const dw = trimmed.match(DELTA_WEEK_RE);
  if (dw?.[1]) {
    const tpl = dict['{pct} 较上周'];
    if (tpl) return tpl.replace('{pct}', dw[1]);
  }
  const gq = trimmed.match(GROUP_QPS_RE);
  if (gq?.[1] && gq[2]) {
    const tpl = dict['{n} 个实例 · 合计 QPS {qps}'];
    if (tpl) return tpl.replace('{n}', gq[1]).replace('{qps}', gq[2]);
  }
  const sd = trimmed.match(SLA_DETAIL_RE);
  if (sd?.[1] && sd[2] && sd[3]) {
    const tpl = dict['SLA 可用率：{sla} · 当前吞吐：{qps} req/s · 月度资源成本：¥{cost}'];
    if (tpl) return tpl.replace('{sla}', sd[1]).replace('{qps}', sd[2]).replace('{cost}', sd[3]);
  }
  const zd = trimmed.match(ZOOM_DESC_RE);
  if (zd?.[1]) {
    const tpl =
      dict[
        '鼠标悬停（或点击）左侧主图即可实时触发 {s}× 高清局部放大镜，切换下方 SKU 同步联动商品视角。'
      ];
    if (tpl) return tpl.replace('{s}', zd[1]);
  }
  const sc = trimmed.match(SPACE_CODE_RE);
  if (sc?.[1] && sc[2]) {
    const head = dict[sc[1]];
    if (head) return `${head} ${sc[2]}`;
  }
  const dn = trimmed.match(DASH_NUM_RE);
  if (dn?.[1] && dn[2]) {
    const head = dict[dn[1].trim()];
    if (head) return `${head}${dn[2]}`;
  }
  const cs = trimmed.match(COUNT_SUFFIX_RE);
  if (cs?.[1] && cs[2]) {
    const head = dict[cs[1].trim()];
    if (head) return `${head}${lookupPiece(dict, cs[2])}`;
  }
  return undefined;
}

function lookupPiece(dict: LocaleDict, text: string): string {
  if (!text || !CJK_RE.test(text) || NON_ZH_SCRIPT_RE.test(text)) return text;
  const exact = dict[text];
  if (exact) return exact;

  const trimmed = text.trim();
  if (trimmed !== text && dict[trimmed]) {
    const start = text.indexOf(trimmed);
    return text.slice(0, start) + dict[trimmed] + text.slice(start + trimmed.length);
  }

  const dyn = translateDynamicPattern(dict, trimmed);
  if (dyn) {
    if (trimmed === text) return dyn;
    const start = text.indexOf(trimmed);
    return text.slice(0, start) + dyn + text.slice(start + trimmed.length);
  }

  const m = text.match(WRAP_RE);
  if (m?.[2] && m[2] !== text) {
    const inner = m[2];
    const hit = dict[inner] ?? translateDynamicPattern(dict, inner);
    if (hit) return `${m[1] ?? ''}${hit}${m[3] ?? ''}`;
  }

  // 常见拼接分隔符（如 "降级方案：自动复制…" 或 "动效 全"）逐段翻译。
  for (const sep of [' · ', ' —— ', ' — ', ' / ', '：', ': ', '，', '、']) {
    if (text.includes(sep)) {
      const parts = text.split(sep);
      let changed = false;
      const mapped = parts.map((part) => {
        const next = lookupPiece(dict, part);
        if (next !== part) changed = true;
        return next;
      });
      if (changed) return mapped.join(sep);
    }
  }

  return text;
}

/** 翻译任意中文 UI/文档文案（支持精确命中、动态模板、多行拆分、首尾标点保留与分段拼接回退）。 */
export function translateCopy(dict: LocaleDict | undefined, raw: string | undefined): string {
  if (!raw) return '';
  if (!dict || !CJK_RE.test(raw) || NON_ZH_SCRIPT_RE.test(raw)) return raw;

  const direct = dict[raw];
  if (direct) return direct;

  const trimmed = raw.trim();
  if (trimmed !== raw && dict[trimmed]) {
    const start = raw.indexOf(trimmed);
    return raw.slice(0, start) + dict[trimmed] + raw.slice(start + trimmed.length);
  }

  if (raw.includes('\n')) {
    const lines = raw.split('\n');
    let changed = false;
    const translated = lines.map((line) => {
      const next = lookupPiece(dict, line);
      if (next !== line) changed = true;
      return next;
    });
    if (changed) return translated.join('\n');
  }

  return lookupPiece(dict, raw);
}

/** 返回绑定的 `tr(text)` 翻译函数。 */
export function useShowcaseTranslator(locale: string): (raw: string | undefined) => string {
  const dict = useLocaleCatalog(locale);
  return (raw) => translateCopy(dict, raw);
}

// —— 可逆 DOM 文本节点翻译器：自动覆盖 94 个 Playground、582 个实时示例、8 大专题实验室与 Vue/WC 舞台 ——
// 注意跳过 React 原生已翻译区域（顶栏/侧栏/移动导航/带 data-ms-i18n-native 标记区块）与代码块，
// 避免在日文/繁中等含汉字语种切向英文时误把日文汉字当作中文源文覆写。
const SKIP_SELECTOR =
  'code, pre, script, style, noscript, svg:not(.ms-chart__svg), .sc-topbar, .sc-mobile-tabs, .sc-sidebar, .sc-code, .sc-codeblock pre, .sc-locale__pop, .sc-appearance__lang, .sc-sidebar__locale, [data-no-translate], [data-ms-i18n-native]';
const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'] as const;

const origTextMap = new WeakMap<Text, string>();
const lastWrittenTextMap = new WeakMap<Text, string>();
const origAttrMap = new WeakMap<Element, Map<string, string>>();
const lastWrittenAttrMap = new WeakMap<Element, Map<string, string>>();

function shouldSkipElement(el: Element | null): boolean {
  if (!el) return true;
  return Boolean(el.closest(SKIP_SELECTOR));
}

function processTextNode(node: Text, dict: LocaleDict | undefined): void {
  const parent = node.parentElement;
  if (!parent || shouldSkipElement(parent)) return;

  const currentVal = node.nodeValue ?? '';
  const prevWritten = lastWrittenTextMap.get(node);

  // 如果 React / Vue / WC 已改写了节点内容（而非我们上次写入的译文），重新校验是否为中文源文。
  if (prevWritten === undefined || currentVal !== prevWritten) {
    if (dict) {
      if (CJK_RE.test(currentVal) && !NON_ZH_SCRIPT_RE.test(currentVal)) {
        const candidate = translateCopy(dict, currentVal);
        if (candidate !== currentVal) {
          origTextMap.set(node, currentVal);
        } else {
          // 词典未命中时绝不缓存，防止非中文汉字（如日文汉字）在切语后覆写新语言文本。
          origTextMap.delete(node);
          lastWrittenTextMap.delete(node);
          return;
        }
      } else {
        origTextMap.delete(node);
        lastWrittenTextMap.delete(node);
        return;
      }
    } else if (!origTextMap.has(node)) {
      return;
    }
  }

  const orig = origTextMap.get(node);
  if (orig === undefined) return;

  const target = dict ? translateCopy(dict, orig) : orig;
  lastWrittenTextMap.set(node, target);
  if (node.nodeValue !== target) {
    node.nodeValue = target;
  }
}

function processElementAttrs(el: Element, dict: LocaleDict | undefined): void {
  if (shouldSkipElement(el)) return;
  for (const attr of TRANSLATABLE_ATTRS) {
    const val = el.getAttribute(attr);
    if (val === null) continue;
    let origs = origAttrMap.get(el);
    let writtens = lastWrittenAttrMap.get(el);
    const prevWritten = writtens?.get(attr);

    if (prevWritten === undefined || val !== prevWritten) {
      if (dict) {
        if (CJK_RE.test(val) && !NON_ZH_SCRIPT_RE.test(val)) {
          const candidate = translateCopy(dict, val);
          if (candidate !== val) {
            if (!origs) {
              origs = new Map();
              origAttrMap.set(el, origs);
            }
            origs.set(attr, val);
          } else {
            origs?.delete(attr);
            writtens?.delete(attr);
            continue;
          }
        } else {
          origs?.delete(attr);
          writtens?.delete(attr);
          continue;
        }
      } else if (!origs?.has(attr)) {
        continue;
      }
    }

    const orig = origs?.get(attr);
    if (orig === undefined) continue;
    const target = dict ? translateCopy(dict, orig) : orig;
    if (!writtens) {
      writtens = new Map();
      lastWrittenAttrMap.set(el, writtens);
    }
    writtens.set(attr, target);
    if (val !== target) {
      el.setAttribute(attr, target);
    }
  }
}

function walkAndApply(root: Node, dict: LocaleDict | undefined): void {
  if (root.nodeType === Node.TEXT_NODE) {
    processTextNode(root as Text, dict);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (shouldSkipElement(el)) return;
  processElementAttrs(el, dict);

  const walker = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let cur: Node | null = walker.nextNode();
  while (cur) {
    if (cur.nodeType === Node.TEXT_NODE) {
      processTextNode(cur as Text, dict);
    } else if (cur.nodeType === Node.ELEMENT_NODE) {
      processElementAttrs(cur as Element, dict);
    }
    cur = walker.nextNode();
  }
}

/** 在展示站根节点挂载可逆 DOM 翻译器：切回 zh-CN 完美还原，切任意语种即时覆盖全部实景内容且永不改动代码块。 */
export function useDomShowcaseTranslator(locale: string): void {
  const dict = useLocaleCatalog(locale);
  const code = canonicalLocale(locale);

  useEffect(() => {
    if (typeof document === 'undefined' || !document.body) return;
    // 非中文语种在词典尚未加载完毕时先等待，加载完成即刻执行全树翻译。
    if (code !== 'zh-CN' && !dict) return;

    let applying = false;
    const apply = (node: Node) => {
      if (applying) return;
      applying = true;
      try {
        walkAndApply(node, code === 'zh-CN' ? undefined : dict);
      } finally {
        applying = false;
      }
    };

    apply(document.body);

    if (code === 'zh-CN') return;

    const observer = new MutationObserver((records) => {
      if (applying) return;
      applying = true;
      try {
        for (const rec of records) {
          if (rec.type === 'characterData') {
            processTextNode(rec.target as Text, dict);
          } else if (rec.type === 'childList') {
            for (const added of rec.addedNodes) {
              walkAndApply(added, dict);
            }
          }
        }
      } finally {
        applying = false;
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      observer.disconnect();
    };
  }, [code, dict]);
}
