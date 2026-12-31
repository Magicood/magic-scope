import { getLocale } from '@magic-scope/core';

export interface ShowcaseText {
  nav: {
    studio: string;
    ai: string;
    theme: string;
    charts: string;
    composites: string;
    icons: string;
    events: string;
    scenarios: string;
    browser: string;
    motion: string;
    fullstack: string;
  };
  topbar: {
    searchPlaceholder: string;
    aiShort: string;
    aiExtra: string;
    appearance: string;
    scheme: string;
    dark: string;
    light: string;
    density: string;
    compact: string;
    comfortable: string;
    spacious: string;
    motion: string;
    full: string;
    subtle: string;
    off: string;
    fx: string;
    fxHigh: string;
    language: string;
    autoDetect: string;
    toLight: string;
    toDark: string;
    openMenu: string;
    closeMenu: string;
  };
  sidebar: {
    drawerTitle: string;
    drawerSearch: string;
    studio: string;
    ai: string;
    theme: string;
    ecosystem: string;
    charts: string;
    composites: string;
    icons: string;
    scenarios: string;
    browser: string;
    motion: string;
    fullstack: string;
    events: string;
    noMatch: string;
    categories: Record<string, string>;
  };
  studio: {
    eyebrow: string;
    titleStart: string;
    titleAccent: string;
    desc: string;
    compare: string;
  };
  doc: {
    propsFromSource: string;
    demoHeading: string;
    vpFull: string;
    vpTablet: string;
    vpMobile: string;
    controls: string;
    reset: string;
    examples: string;
    examplesMultiTag: string;
    examplesSingleTag: string;
    exampleLiveMulti: string;
    exampleLiveSingle: string;
    props: string;
    colName: string;
    colType: string;
    colDefault: string;
    colDesc: string;
    required: string;
    eventsHeading: string;
    ownEventsSuffix: string;
    paramsLabel: string;
    nativeEventsPrefix: string;
    nativeEventsSuffix: string;
    commonEventsLink: string;
    localeBadge: string;
  };
  code: {
    headless: string;
    server: string;
    copy: string;
    copied: string;
    expand: string;
    collapse: string;
  };
}

const ZH_CN: ShowcaseText = {
  nav: {
    studio: '工作台',
    ai: '✦ AI 编排',
    theme: '主题',
    charts: '表格与图表',
    composites: '复合组件',
    icons: '图标',
    events: '事件',
    scenarios: '场景',
    browser: '浏览器',
    motion: '动效',
    fullstack: '全栈',
  },
  topbar: {
    searchPlaceholder: '筛组件…',
    aiShort: '✦ AI',
    aiExtra: ' 助手',
    appearance: '外观',
    scheme: '配色',
    dark: '暗',
    light: '亮',
    density: '密度',
    compact: '紧',
    comfortable: '中',
    spacious: '松',
    motion: '动效',
    full: '全',
    subtle: '弱',
    off: '关',
    fx: '光影',
    fxHigh: '强',
    language: '语言',
    autoDetect: '跟随浏览器语言',
    toLight: '切换为亮色模式',
    toDark: '切换为暗色模式',
    openMenu: '打开组件导航菜单',
    closeMenu: '关闭组件导航菜单',
  },
  sidebar: {
    drawerTitle: '✦ 全部组件与实验室',
    drawerSearch: '筛 94 个组件或实验室…',
    studio: '◇ 多框架工作台',
    ai: '✦ AI 智能编排台',
    theme: '◐ 主题与自定义',
    ecosystem: '进阶与生态 Ecosystem',
    charts: '◈ 表格与图表',
    composites: '❖ 常用复合组件',
    icons: '◇ 自研图标库',
    scenarios: '⬡ 复杂场景与手势',
    browser: '◈ 浏览器前沿能力',
    motion: '✧ 动效与物理交互',
    fullstack: '⚡ 全栈后端 & MCP',
    events: '◎ 通用事件速查',
    noMatch: '没有匹配的组件',
    categories: {
      actions: '操作 Actions',
      typography: '文字排版 Typography',
      layout: '布局 Layout',
      forms: '表单 Forms',
      data: '数据展示 Data Display',
      feedback: '反馈 Feedback',
      navigation: '导航 Navigation',
      overlay: '浮层 Overlay',
      composite: '复合 Composite',
    },
  },
  studio: {
    eyebrow: 'Aurora Craft · 多框架同源重构 · 9 语种 + RTL',
    titleStart: '一套极光设计语言，',
    titleAccent: '跨框架原生呈现',
    desc: '底层由 @magic-scope/tokens（28 套 OKLCH 主题）、@magic-scope/styles（共享级联层与逻辑属性 RTL）、@magic-scope/core（22 大无头场景与 9 语种 i18n 内核）、@magic-scope/browser（34 项全端/移动前沿 Web API）、@magic-scope/server 与 @magic-scope/mcp 统一驱动，上层原生对齐 React、Vue 3 与 Web Components。',
    compare: '三框架并排对比',
  },
  doc: {
    propsFromSource: 'props 源自源码 ✓',
    demoHeading: '演示 Demo',
    vpFull: '自适应',
    vpTablet: '平板 768',
    vpMobile: '移动 390',
    controls: '参数',
    reset: '重置',
    examples: '示例 Examples',
    examplesMultiTag: 'React · Vue 3 · Web Components 同步覆盖 ✓',
    examplesSingleTag: '代码即运行物 ✓',
    exampleLiveMulti: '实时渲染 · React / Vue 3 / Web Components 三端示例源码',
    exampleLiveSingle: '实时渲染 + 真实源码，同一文件',
    props: '参数 Props（自动抽取自 TS）',
    colName: '名称',
    colType: '类型',
    colDefault: '默认值',
    colDesc: '说明',
    required: '必填',
    eventsHeading: '事件 Events',
    ownEventsSuffix: '个组件专有',
    paramsLabel: '参数',
    nativeEventsPrefix: '+ 透传原生',
    nativeEventsSuffix:
      '的全部标准事件（React onClick / Vue 3 @click / Web Components addEventListener）—— 完整三框架映射清单与示例见',
    commonEventsLink: '通用事件 →',
    localeBadge: '已联动 9 语种 i18n',
  },
  code: {
    headless: '纯 JS / 内核',
    server: 'Node 后端 / MCP',
    copy: '复制',
    copied: '已复制 ✓',
    expand: '展开代码 ▼',
    collapse: '收起代码 ▲',
  },
};

const ZH_TW: ShowcaseText = {
  nav: {
    studio: '工作台',
    ai: '✦ AI 編排',
    theme: '主題',
    charts: '表格與圖表',
    composites: '複合元件',
    icons: '圖示',
    events: '事件',
    scenarios: '場景',
    browser: '瀏覽器',
    motion: '動效',
    fullstack: '全端',
  },
  topbar: {
    searchPlaceholder: '篩選元件…',
    aiShort: '✦ AI',
    aiExtra: ' 助手',
    appearance: '外觀',
    scheme: '配色',
    dark: '暗',
    light: '亮',
    density: '密度',
    compact: '緊',
    comfortable: '中',
    spacious: '鬆',
    motion: '動效',
    full: '全',
    subtle: '弱',
    off: '關',
    fx: '光影',
    fxHigh: '強',
    language: '語言',
    autoDetect: '跟隨瀏覽器語言',
    toLight: '切換為亮色模式',
    toDark: '切換為暗色模式',
    openMenu: '開啟元件導覽選單',
    closeMenu: '關閉元件導覽選單',
  },
  sidebar: {
    drawerTitle: '✦ 全部元件與實驗室',
    drawerSearch: '篩選 94 個元件或實驗室…',
    studio: '◇ 多框架工作台',
    ai: '✦ AI 智慧編排台',
    theme: '◐ 主題與自訂',
    ecosystem: '進階與生態 Ecosystem',
    charts: '◈ 表格與圖表',
    composites: '❖ 常用複合元件',
    icons: '◇ 自研圖示庫',
    scenarios: '⬡ 複雜場景與手勢',
    browser: '◈ 瀏覽器前沿能力',
    motion: '✧ 動效與物理互動',
    fullstack: '⚡ 全端後端 & MCP',
    events: '◎ 通用事件速查',
    noMatch: '沒有符合條件的元件',
    categories: {
      actions: '操作 Actions',
      typography: '文字排版 Typography',
      layout: '版面 Layout',
      forms: '表單 Forms',
      data: '資料展示 Data Display',
      feedback: '回饋 Feedback',
      navigation: '導覽 Navigation',
      overlay: '浮層 Overlay',
      composite: '複合 Composite',
    },
  },
  studio: {
    eyebrow: 'Aurora Craft · 多框架同源重構 · 9 語系 + RTL',
    titleStart: '一套極光設計語言，',
    titleAccent: '跨框架原生呈現',
    desc: '底層由 @magic-scope/tokens（28 套 OKLCH 主題）、@magic-scope/styles（共享級聯層與 RTL 邏輯屬性）、@magic-scope/core（22 大場景與 9 語系 i18n 核心）、@magic-scope/browser（34 項全端/行動 Web API）、@magic-scope/server 與 @magic-scope/mcp 驅動，上層原生對齊 React、Vue 3 與 Web Components。',
    compare: '三框架並排對比',
  },
  doc: {
    propsFromSource: 'props 源自原始碼 ✓',
    demoHeading: '互動演示 Demo',
    vpFull: '自適應',
    vpTablet: '平板 768',
    vpMobile: '行動 390',
    controls: '參數',
    reset: '重設',
    examples: '範例 Examples',
    examplesMultiTag: 'React · Vue 3 · Web Components 同步覆蓋 ✓',
    examplesSingleTag: '程式碼即執行物 ✓',
    exampleLiveMulti: '即時渲染 · React / Vue 3 / Web Components 三端範例碼',
    exampleLiveSingle: '即時渲染 + 真實原始碼，同一檔案',
    props: '參數 Props（自動擷取自 TS）',
    colName: '名稱',
    colType: '型別',
    colDefault: '預設值',
    colDesc: '說明',
    required: '必填',
    eventsHeading: '事件 Events',
    ownEventsSuffix: '個元件專有',
    paramsLabel: '參數',
    nativeEventsPrefix: '+ 透傳原生',
    nativeEventsSuffix:
      '的全部標準事件（React onClick / Vue 3 @click / Web Components addEventListener）—— 完整三框架對應清單見',
    commonEventsLink: '通用事件 →',
    localeBadge: '已連動 9 語系 i18n',
  },
  code: {
    headless: '純 JS / 核心',
    server: 'Node 後端 / MCP',
    copy: '複製',
    copied: '已複製 ✓',
    expand: '展開程式碼 ▼',
    collapse: '收合程式碼 ▲',
  },
};

const EN_US: ShowcaseText = {
  nav: {
    studio: 'Studio',
    ai: '✦ AI Studio',
    theme: 'Themes',
    charts: 'Tables & Charts',
    composites: 'Composites',
    icons: 'Icons',
    events: 'Events',
    scenarios: 'Scenarios',
    browser: 'Browser',
    motion: 'Motion',
    fullstack: 'Fullstack',
  },
  topbar: {
    searchPlaceholder: 'Filter components…',
    aiShort: '✦ AI',
    aiExtra: ' Copilot',
    appearance: 'View',
    scheme: 'Theme',
    dark: 'Dark',
    light: 'Light',
    density: 'Density',
    compact: 'Sm',
    comfortable: 'Md',
    spacious: 'Lg',
    motion: 'Motion',
    full: 'Full',
    subtle: 'Low',
    off: 'Off',
    fx: 'Glow',
    fxHigh: 'High',
    language: 'Language',
    autoDetect: 'Match browser locale',
    toLight: 'Switch to light mode',
    toDark: 'Switch to dark mode',
    openMenu: 'Open navigation menu',
    closeMenu: 'Close navigation menu',
  },
  sidebar: {
    drawerTitle: '✦ Components & Labs',
    drawerSearch: 'Filter 94 components or labs…',
    studio: '◇ Multi-Framework Studio',
    ai: '✦ AI Orchestrator',
    theme: '◐ Themes & Customizer',
    ecosystem: 'Ecosystem & Labs',
    charts: '◈ Tables & Charts',
    composites: '❖ Business Composites',
    icons: '◇ Icon Library',
    scenarios: '⬡ Scenarios & Gestures',
    browser: '◈ Browser & Mobile APIs',
    motion: '✧ Motion & Physics',
    fullstack: '⚡ Fullstack & MCP',
    events: '◎ Common Events',
    noMatch: 'No matching components',
    categories: {
      actions: 'Actions',
      typography: 'Typography',
      layout: 'Layout',
      forms: 'Forms',
      data: 'Data Display',
      feedback: 'Feedback',
      navigation: 'Navigation',
      overlay: 'Overlay',
      composite: 'Composite',
    },
  },
  studio: {
    eyebrow: 'Aurora Craft · Unified Multi-Framework · 9 Locales + RTL',
    titleStart: 'One Aurora Design Language, ',
    titleAccent: 'Rendered Natively Everywhere',
    desc: 'Powered by @magic-scope/tokens (28 OKLCH presets), @magic-scope/styles (cascade layers + logical RTL), @magic-scope/core (22 scenario engines + 9-locale i18n), @magic-scope/browser (34 desktop & mobile Web APIs), @magic-scope/server and @magic-scope/mcp — natively aligned across React, Vue 3, and Web Components.',
    compare: 'Side-by-Side (3F)',
  },
  doc: {
    propsFromSource: 'Props from Source ✓',
    demoHeading: 'Interactive Demo',
    vpFull: 'Fluid',
    vpTablet: 'Tablet 768',
    vpMobile: 'Mobile 390',
    controls: 'Controls',
    reset: 'Reset',
    examples: 'Examples',
    examplesMultiTag: 'React · Vue 3 · Web Components Parity ✓',
    examplesSingleTag: 'Live Source ✓',
    exampleLiveMulti: 'Live render · React / Vue 3 / Web Components source',
    exampleLiveSingle: 'Live render + real source file',
    props: 'Props (Extracted from TypeScript)',
    colName: 'Name',
    colType: 'Type',
    colDefault: 'Default',
    colDesc: 'Description',
    required: 'Required',
    eventsHeading: 'Events',
    ownEventsSuffix: 'component-specific',
    paramsLabel: 'Params',
    nativeEventsPrefix: '+ Forwards all native',
    nativeEventsSuffix:
      'events (React onClick / Vue 3 @click / Web Components addEventListener) — full cross-framework guide in',
    commonEventsLink: 'Common Events →',
    localeBadge: '9-Locale i18n Active',
  },
  code: {
    headless: 'Vanilla JS / Core',
    server: 'Node Server / MCP',
    copy: 'Copy',
    copied: 'Copied ✓',
    expand: 'Show Code ▼',
    collapse: 'Hide Code ▲',
  },
};

const JA_JP: ShowcaseText = {
  nav: {
    studio: 'スタジオ',
    ai: '✦ AI 構成',
    theme: 'テーマ',
    charts: '表とチャート',
    composites: '複合ウィジェット',
    icons: 'アイコン',
    events: 'イベント',
    scenarios: 'シナリオ',
    browser: 'ブラウザ',
    motion: 'モーション',
    fullstack: 'フルスタック',
  },
  topbar: {
    searchPlaceholder: 'コンポーネント検索…',
    aiShort: '✦ AI',
    aiExtra: ' 支援',
    appearance: '外観',
    scheme: '配色',
    dark: '暗',
    light: '明',
    density: '密度',
    compact: '密',
    comfortable: '中',
    spacious: '広',
    motion: '動き',
    full: '全',
    subtle: '弱',
    off: '切',
    fx: '光彩',
    fxHigh: '強',
    language: '言語',
    autoDetect: 'ブラウザ言語に合わせる',
    toLight: 'ライトモードに切替',
    toDark: 'ダークモードに切替',
    openMenu: 'ナビゲーションを開く',
    closeMenu: 'ナビゲーションを閉じる',
  },
  sidebar: {
    drawerTitle: '✦ 全コンポーネント & ラボ',
    drawerSearch: '94 コンポーネントやラボを検索…',
    studio: '◇ マルチフレームワーク',
    ai: '✦ AI オーケストレーター',
    theme: '◐ テーマ & カスタム',
    ecosystem: 'エコシステム & ラボ',
    charts: '◈ テーブル & チャート',
    composites: '❖ 業務複合ウィジェット',
    icons: '◇ 自研アイコン集',
    scenarios: '⬡ 複合シナリオ & ジェスチャ',
    browser: '◈ ブラウザ & モバイル API',
    motion: '✧ モーション & 物理演算',
    fullstack: '⚡ フルスタック & MCP',
    events: '◎ 共通イベント一覧',
    noMatch: '該当するコンポーネントがありません',
    categories: {
      actions: 'アクション Actions',
      typography: 'タイポグラフィ Typography',
      layout: 'レイアウト Layout',
      forms: 'フォーム Forms',
      data: 'データ表示 Data Display',
      feedback: 'フィードバック Feedback',
      navigation: 'ナビゲーション Navigation',
      overlay: 'オーバーレイ Overlay',
      composite: '複合 Composite',
    },
  },
  studio: {
    eyebrow: 'Aurora Craft · マルチフレームワーク統合 · 9 言語 + RTL',
    titleStart: 'ひとつのオーロラ設計言語を、',
    titleAccent: '全フレームワークへネイティブ実装',
    desc: '@magic-scope/tokens（28 種 OKLCH テーマ）、@magic-scope/styles、@magic-scope/core（22 複合エンジン + 9 言語 i18n）、@magic-scope/browser（34 Web API）、@magic-scope/server、@magic-scope/mcp を共有し、React・Vue 3・Web Components を完全統一。',
    compare: '3 フレームワーク並列比較',
  },
  doc: {
    propsFromSource: 'ソース自動抽出 ✓',
    demoHeading: 'インタラクティブ Demo',
    vpFull: 'レスポンシブ',
    vpTablet: 'タブレット 768',
    vpMobile: 'モバイル 390',
    controls: 'プロパティ',
    reset: 'リセット',
    examples: '使用例 Examples',
    examplesMultiTag: 'React · Vue 3 · Web Components 完全対応 ✓',
    examplesSingleTag: 'ライブソース ✓',
    exampleLiveMulti: 'ライブ描画 · React / Vue 3 / Web Components 3端ソース',
    exampleLiveSingle: 'ライブ描画 + 実ソースコード',
    props: 'Props（TypeScript 自動抽出）',
    colName: '名前',
    colType: '型',
    colDefault: '初期値',
    colDesc: '説明',
    required: '必須',
    eventsHeading: 'イベント Events',
    ownEventsSuffix: '件の固有イベント',
    paramsLabel: '引数',
    nativeEventsPrefix: '+ ネイティブ',
    nativeEventsSuffix:
      'の標準イベントをすべて透過（React onClick / Vue 3 @click / Web Components addEventListener）— 詳細は',
    commonEventsLink: '共通イベント →',
    localeBadge: '9 言語 i18n 連動中',
  },
  code: {
    headless: '純 JS / コア',
    server: 'Node サーバー / MCP',
    copy: 'コピー',
    copied: 'コピー済 ✓',
    expand: 'コードを表示 ▼',
    collapse: 'コードを隠す ▲',
  },
};

const KO_KR: ShowcaseText = {
  nav: {
    studio: '스튜디오',
    ai: '✦ AI 편성',
    theme: '테마',
    charts: '테이블 & 차트',
    composites: '복합 위젯',
    icons: '아이콘',
    events: '이벤트',
    scenarios: '시나리오',
    browser: '브라우저',
    motion: '모션',
    fullstack: '풀스택',
  },
  topbar: {
    searchPlaceholder: '컴포넌트 검색…',
    aiShort: '✦ AI',
    aiExtra: ' 코파일럿',
    appearance: '외관',
    scheme: '테마',
    dark: '다크',
    light: '라이트',
    density: '밀도',
    compact: '좁게',
    comfortable: '보통',
    spacious: '넓게',
    motion: '모션',
    full: '전체',
    subtle: '약함',
    off: '끔',
    fx: '광원',
    fxHigh: '강함',
    language: '언어',
    autoDetect: '브라우저 언어 자동 감지',
    toLight: '라이트 모드로 전환',
    toDark: '다크 모드로 전환',
    openMenu: '탐색 메뉴 열기',
    closeMenu: '탐색 메뉴 닫기',
  },
  sidebar: {
    drawerTitle: '✦ 전체 컴포넌트 및 랩',
    drawerSearch: '94개 컴포넌트 또는 랩 검색…',
    studio: '◇ 멀티 프레임워크 스튜디오',
    ai: '✦ AI 오케스트레이터',
    theme: '◐ 테마 및 커스터마이저',
    ecosystem: '확장 생태계 Ecosystem',
    charts: '◈ 테이블 & 차트',
    composites: '❖ 비즈니스 복합 위젯',
    icons: '◇ 자체 아이콘 라이브러리',
    scenarios: '⬡ 복합 시나리오 & 제스처',
    browser: '◈ 브라우저 & 모바일 API',
    motion: '✧ 모션 & 물리 인터랙션',
    fullstack: '⚡ 풀스택 & MCP',
    events: '◎ 공통 이벤트 참조',
    noMatch: '일치하는 컴포넌트가 없습니다',
    categories: {
      actions: '액션 Actions',
      typography: '타이포그래피 Typography',
      layout: '레이아웃 Layout',
      forms: '폼 Forms',
      data: '데이터 표시 Data Display',
      feedback: '피드백 Feedback',
      navigation: '내비게이션 Navigation',
      overlay: '오버레이 Overlay',
      composite: '복합 Composite',
    },
  },
  studio: {
    eyebrow: 'Aurora Craft · 멀티 프레임워크 통합 · 9개 언어 + RTL',
    titleStart: '하나의 오로라 디자인 언어로, ',
    titleAccent: '모든 프레임워크를 네이티브 구현',
    desc: '@magic-scope/tokens(28종 OKLCH 테마), @magic-scope/styles, @magic-scope/core(22종 시나리오 엔진 + 9개 언어 i18n), @magic-scope/browser(34종 웹 API), @magic-scope/server 및 @magic-scope/mcp 기반으로 React, Vue 3, Web Components를 완벽 정렬합니다.',
    compare: '3개 프레임워크 나란히 비교',
  },
  doc: {
    propsFromSource: '소스 자동 추출 ✓',
    demoHeading: '인터랙티브 Demo',
    vpFull: '반응형',
    vpTablet: '태블릿 768',
    vpMobile: '모바일 390',
    controls: '속성 제어',
    reset: '초기화',
    examples: '예제 Examples',
    examplesMultiTag: 'React · Vue 3 · Web Components 완전 정렬 ✓',
    examplesSingleTag: '라이브 소스 ✓',
    exampleLiveMulti: '실시간 렌더링 · React / Vue 3 / Web Components 소스',
    exampleLiveSingle: '실시간 렌더링 + 실제 소스 파일',
    props: 'Props (TS 자동 추출)',
    colName: '이름',
    colType: '타입',
    colDefault: '기본값',
    colDesc: '설명',
    required: '필수',
    eventsHeading: '이벤트 Events',
    ownEventsSuffix: '개 고유 이벤트',
    paramsLabel: '매개변수',
    nativeEventsPrefix: '+ 네이티브',
    nativeEventsSuffix:
      '표준 이벤트를 모두 전달합니다 (React onClick / Vue 3 @click / Web Components addEventListener) — 전체 가이드는',
    commonEventsLink: '공통 이벤트 →',
    localeBadge: '9개 언어 i18n 활성',
  },
  code: {
    headless: '순수 JS / 코어',
    server: 'Node 백엔드 / MCP',
    copy: '복사',
    copied: '복사됨 ✓',
    expand: '코드 펼치기 ▼',
    collapse: '코드 접기 ▲',
  },
};

const ES_ES: ShowcaseText = {
  nav: {
    studio: 'Estudio',
    ai: '✦ Estudio IA',
    theme: 'Temas',
    charts: 'Tablas y Gráficos',
    composites: 'Compuestos',
    icons: 'Iconos',
    events: 'Eventos',
    scenarios: 'Escenarios',
    browser: 'Navegador',
    motion: 'Animación',
    fullstack: 'Fullstack',
  },
  topbar: {
    searchPlaceholder: 'Filtrar componentes…',
    aiShort: '✦ IA',
    aiExtra: ' Asistente',
    appearance: 'Vista',
    scheme: 'Tema',
    dark: 'Osc',
    light: 'Cla',
    density: 'Dens.',
    compact: 'Peq',
    comfortable: 'Med',
    spacious: 'Amp',
    motion: 'Mov.',
    full: 'Alto',
    subtle: 'Sutil',
    off: 'No',
    fx: 'Brillo',
    fxHigh: 'Alto',
    language: 'Idioma',
    autoDetect: 'Usar idioma del navegador',
    toLight: 'Cambiar a modo claro',
    toDark: 'Cambiar a modo oscuro',
    openMenu: 'Abrir navegación',
    closeMenu: 'Cerrar navegación',
  },
  sidebar: {
    drawerTitle: '✦ Componentes y Laboratorios',
    drawerSearch: 'Buscar entre 94 componentes…',
    studio: '◇ Estudio Multifremework',
    ai: '✦ Orquestador IA',
    theme: '◐ Temas y Personalización',
    ecosystem: 'Ecosistema y Labs',
    charts: '◈ Tablas y Gráficos',
    composites: '❖ Widgets Compuestos',
    icons: '◇ Librería de Iconos',
    scenarios: '⬡ Escenarios y Gestos',
    browser: '◈ APIs Web y Móviles',
    motion: '✧ Física y Animación',
    fullstack: '⚡ Fullstack y MCP',
    events: '◎ Eventos Comunes',
    noMatch: 'Sin componentes coincidentes',
    categories: {
      actions: 'Acciones',
      typography: 'Tipografía',
      layout: 'Diseño',
      forms: 'Formularios',
      data: 'Datos',
      feedback: 'Feedback',
      navigation: 'Navegación',
      overlay: 'Capas',
      composite: 'Compuestos',
    },
  },
  studio: {
    eyebrow: 'Aurora Craft · Unificación Multifremework · 9 Idiomas + RTL',
    titleStart: 'Un lenguaje de diseño Aurora, ',
    titleAccent: 'nativo en cada framework',
    desc: 'Impulsado por @magic-scope/tokens (28 temas OKLCH), @magic-scope/styles, @magic-scope/core (22 motores + i18n en 9 idiomas), @magic-scope/browser (34 Web APIs), @magic-scope/server y @magic-scope/mcp para React, Vue 3 y Web Components.',
    compare: 'Comparación 3F',
  },
  doc: {
    propsFromSource: 'Props del código ✓',
    demoHeading: 'Demo interactiva',
    vpFull: 'Fluido',
    vpTablet: 'Tableta 768',
    vpMobile: 'Móvil 390',
    controls: 'Controles',
    reset: 'Restablecer',
    examples: 'Ejemplos',
    examplesMultiTag: 'React · Vue 3 · Web Components sincronizados ✓',
    examplesSingleTag: 'Código en vivo ✓',
    exampleLiveMulti: 'Renderizado en vivo · Código React / Vue 3 / Web Components',
    exampleLiveSingle: 'Renderizado en vivo + código real',
    props: 'Props (Extraídos de TS)',
    colName: 'Nombre',
    colType: 'Tipo',
    colDefault: 'Por defecto',
    colDesc: 'Descripción',
    required: 'Obligatorio',
    eventsHeading: 'Eventos',
    ownEventsSuffix: 'propios del componente',
    paramsLabel: 'Parámetros',
    nativeEventsPrefix: '+ Reenvía todos los eventos nativos de',
    nativeEventsSuffix:
      '(React onClick / Vue 3 @click / Web Components addEventListener) — ver guía en',
    commonEventsLink: 'Eventos comunes →',
    localeBadge: 'i18n de 9 idiomas activo',
  },
  code: {
    headless: 'JS Puro / Núcleo',
    server: 'Servidor Node / MCP',
    copy: 'Copiar',
    copied: 'Copiado ✓',
    expand: 'Ver código ▼',
    collapse: 'Ocultar código ▲',
  },
};

const FR_FR: ShowcaseText = {
  nav: {
    studio: 'Studio',
    ai: '✦ Studio IA',
    theme: 'Thèmes',
    charts: 'Tables & Graphiques',
    composites: 'Composites',
    icons: 'Icônes',
    events: 'Événements',
    scenarios: 'Scénarios',
    browser: 'Navigateur',
    motion: 'Animation',
    fullstack: 'Fullstack',
  },
  topbar: {
    searchPlaceholder: 'Filtrer les composants…',
    aiShort: '✦ IA',
    aiExtra: ' Copilote',
    appearance: 'Vue',
    scheme: 'Thème',
    dark: 'Som.',
    light: 'Clair',
    density: 'Dens.',
    compact: 'Fin',
    comfortable: 'Moy',
    spacious: 'Large',
    motion: 'Mouv.',
    full: 'Max',
    subtle: 'Doux',
    off: 'Off',
    fx: 'Éclat',
    fxHigh: 'Fort',
    language: 'Langue',
    autoDetect: 'Langue du navigateur',
    toLight: 'Passer en mode clair',
    toDark: 'Passer en mode sombre',
    openMenu: 'Ouvrir le menu',
    closeMenu: 'Fermer le menu',
  },
  sidebar: {
    drawerTitle: '✦ Composants & Labos',
    drawerSearch: 'Filtrer 94 composants ou labos…',
    studio: '◇ Studio Multi-Framework',
    ai: '✦ Orchestrateur IA',
    theme: '◐ Thèmes & Atelier',
    ecosystem: 'Écosystème & Labos',
    charts: '◈ Tables & Graphiques',
    composites: '❖ Widgets Composites',
    icons: '◇ Bibliothèque d’Icônes',
    scenarios: '⬡ Scénarios & Gestes',
    browser: '◈ APIs Web & Mobiles',
    motion: '✧ Physique & Mouvement',
    fullstack: '⚡ Fullstack & MCP',
    events: '◎ Événements Communs',
    noMatch: 'Aucun composant correspondant',
    categories: {
      actions: 'Actions',
      typography: 'Typographie',
      layout: 'Mise en page',
      forms: 'Formulaires',
      data: 'Données',
      feedback: 'Retours',
      navigation: 'Navigation',
      overlay: 'Superpositions',
      composite: 'Composites',
    },
  },
  studio: {
    eyebrow: 'Aurora Craft · Multi-Framework Unifié · 9 Langues + RTL',
    titleStart: 'Un langage Aurora, ',
    titleAccent: 'rendu nativement partout',
    desc: 'Propulsé par @magic-scope/tokens (28 thèmes OKLCH), @magic-scope/styles, @magic-scope/core (22 moteurs + i18n 9 langues), @magic-scope/browser (34 Web APIs), @magic-scope/server et @magic-scope/mcp — aligné sur React, Vue 3 et Web Components.',
    compare: 'Comparaison 3F',
  },
  doc: {
    propsFromSource: 'Props du code source ✓',
    demoHeading: 'Démo interactive',
    vpFull: 'Fluide',
    vpTablet: 'Tablette 768',
    vpMobile: 'Mobile 390',
    controls: 'Contrôles',
    reset: 'Réinitialiser',
    examples: 'Exemples',
    examplesMultiTag: 'Parité React · Vue 3 · Web Components ✓',
    examplesSingleTag: 'Code en direct ✓',
    exampleLiveMulti: 'Rendu en direct · Sources React / Vue 3 / Web Components',
    exampleLiveSingle: 'Rendu en direct + fichier source',
    props: 'Props (Extrait de TS)',
    colName: 'Nom',
    colType: 'Type',
    colDefault: 'Défaut',
    colDesc: 'Description',
    required: 'Requis',
    eventsHeading: 'Événements',
    ownEventsSuffix: 'spécifiques au composant',
    paramsLabel: 'Paramètres',
    nativeEventsPrefix: '+ Transmet tous les événements natifs de',
    nativeEventsSuffix:
      '(React onClick / Vue 3 @click / Web Components addEventListener) — voir le guide dans',
    commonEventsLink: 'Événements communs →',
    localeBadge: 'i18n 9 langues actif',
  },
  code: {
    headless: 'JS Pur / Noyau',
    server: 'Serveur Node / MCP',
    copy: 'Copier',
    copied: 'Copié ✓',
    expand: 'Afficher le code ▼',
    collapse: 'Masquer le code ▲',
  },
};

const DE_DE: ShowcaseText = {
  nav: {
    studio: 'Studio',
    ai: '✦ KI-Studio',
    theme: 'Themes',
    charts: 'Tabellen & Charts',
    composites: 'Komposite',
    icons: 'Icons',
    events: 'Events',
    scenarios: 'Szenarien',
    browser: 'Browser',
    motion: 'Motion',
    fullstack: 'Fullstack',
  },
  topbar: {
    searchPlaceholder: 'Komponenten filtern…',
    aiShort: '✦ KI',
    aiExtra: ' Copilot',
    appearance: 'Ansicht',
    scheme: 'Modus',
    dark: 'Dunk.',
    light: 'Hell',
    density: 'Dichte',
    compact: 'Eng',
    comfortable: 'Norm',
    spacious: 'Weit',
    motion: 'Beweg.',
    full: 'Voll',
    subtle: 'Sanft',
    off: 'Aus',
    fx: 'Glanz',
    fxHigh: 'Hoch',
    language: 'Sprache',
    autoDetect: 'Browsersprache erkennen',
    toLight: 'Zum Hellmodus wechseln',
    toDark: 'Zum Dunkelmodus wechseln',
    openMenu: 'Navigation öffnen',
    closeMenu: 'Navigation schließen',
  },
  sidebar: {
    drawerTitle: '✦ Komponenten & Labs',
    drawerSearch: '94 Komponenten oder Labs filtern…',
    studio: '◇ Multi-Framework Studio',
    ai: '✦ KI-Orchestrator',
    theme: '◐ Themes & Customizer',
    ecosystem: 'Ökosystem & Labs',
    charts: '◈ Tabellen & Charts',
    composites: '❖ Business-Komposite',
    icons: '◇ Icon-Bibliothek',
    scenarios: '⬡ Szenarien & Gesten',
    browser: '◈ Browser- & Mobile-APIs',
    motion: '✧ Physik & Motion',
    fullstack: '⚡ Fullstack & MCP',
    events: '◎ Standard-Events',
    noMatch: 'Keine passenden Komponenten',
    categories: {
      actions: 'Aktionen',
      typography: 'Typografie',
      layout: 'Layout',
      forms: 'Formulare',
      data: 'Datenanzeige',
      feedback: 'Feedback',
      navigation: 'Navigation',
      overlay: 'Overlays',
      composite: 'Komposit',
    },
  },
  studio: {
    eyebrow: 'Aurora Craft · Einheitliches Multi-Framework · 9 Sprachen + RTL',
    titleStart: 'Eine Aurora-Designsprache, ',
    titleAccent: 'nativ in jedem Framework',
    desc: 'Angetrieben von @magic-scope/tokens (28 OKLCH-Themes), @magic-scope/styles, @magic-scope/core (22 Engines + 9-Sprachen-i18n), @magic-scope/browser (34 Web-APIs), @magic-scope/server und @magic-scope/mcp — nativ für React, Vue 3 und Web Components.',
    compare: '3F-Vergleich',
  },
  doc: {
    propsFromSource: 'Props aus Quellcode ✓',
    demoHeading: 'Interaktive Demo',
    vpFull: 'Fluid',
    vpTablet: 'Tablet 768',
    vpMobile: 'Mobil 390',
    controls: 'Parameter',
    reset: 'Zurücksetzen',
    examples: 'Beispiele',
    examplesMultiTag: 'React · Vue 3 · Web Components synchron ✓',
    examplesSingleTag: 'Live-Code ✓',
    exampleLiveMulti: 'Live-Vorschau · React / Vue 3 / Web Components Quellcode',
    exampleLiveSingle: 'Live-Vorschau + echter Quellcode',
    props: 'Props (Aus TS extrahiert)',
    colName: 'Name',
    colType: 'Typ',
    colDefault: 'Standard',
    colDesc: 'Beschreibung',
    required: 'Erforderlich',
    eventsHeading: 'Events',
    ownEventsSuffix: 'komponentenspezifisch',
    paramsLabel: 'Parameter',
    nativeEventsPrefix: '+ Leitet alle nativen Events von',
    nativeEventsSuffix:
      'weiter (React onClick / Vue 3 @click / Web Components addEventListener) — Übersicht unter',
    commonEventsLink: 'Standard-Events →',
    localeBadge: '9-Sprachen-i18n aktiv',
  },
  code: {
    headless: 'Vanilla JS / Core',
    server: 'Node-Server / MCP',
    copy: 'Kopieren',
    copied: 'Kopiert ✓',
    expand: 'Code anzeigen ▼',
    collapse: 'Code ausblenden ▲',
  },
};

const AR_SA: ShowcaseText = {
  nav: {
    studio: 'الاستوديو',
    ai: '✦ تنسيق AI',
    theme: 'السمات',
    charts: 'الجداول والرسوم',
    composites: 'المركّبات',
    icons: 'الأيقونات',
    events: 'الأحداث',
    scenarios: 'السيناريوهات',
    browser: 'المتصفح',
    motion: 'الحركة',
    fullstack: 'الخدمات',
  },
  topbar: {
    searchPlaceholder: 'تصفية المكوّنات…',
    aiShort: '✦ AI',
    aiExtra: ' مساعد',
    appearance: 'المظهر',
    scheme: 'النمط',
    dark: 'داكن',
    light: 'فاتح',
    density: 'الكثافة',
    compact: 'ضيق',
    comfortable: 'متوسط',
    spacious: 'واسع',
    motion: 'الحركة',
    full: 'كامل',
    subtle: 'خفيف',
    off: 'إيقاف',
    fx: 'التوهج',
    fxHigh: 'قوي',
    language: 'اللغة',
    autoDetect: 'مطابقة لغة المتصفح',
    toLight: 'التبديل إلى الوضع الفاتح',
    toDark: 'التبديل إلى الوضع الداكن',
    openMenu: 'فتح قائمة التنقل',
    closeMenu: 'إغلاق قائمة التنقل',
  },
  sidebar: {
    drawerTitle: '✦ جميع المكوّنات والمختبرات',
    drawerSearch: 'ابحث في 94 مكوّناً ومختبراً…',
    studio: '◇ استوديو الأطر المتعددة',
    ai: '✦ منسّق الذكاء الاصطناعي',
    theme: '◐ السمات والتخصيص',
    ecosystem: 'المختبرات والمنظومة',
    charts: '◈ الجداول والرسوم البيانية',
    composites: '❖ المكوّنات المركّبة للأعمال',
    icons: '◇ مكتبة الأيقونات',
    scenarios: '⬡ السيناريوهات والإيماءات',
    browser: '◈ واجهات المتصفح والجوال',
    motion: '✧ الحركة والفيزياء',
    fullstack: '⚡ الخادم و MCP',
    events: '◎ الأحداث المشتركة',
    noMatch: 'لا توجد مكوّنات مطابقة',
    categories: {
      actions: 'الإجراءات Actions',
      typography: 'النصوص Typography',
      layout: 'التخطيط Layout',
      forms: 'النماذج Forms',
      data: 'عرض البيانات Data Display',
      feedback: 'التنبيهات Feedback',
      navigation: 'التنقل Navigation',
      overlay: 'الطبقات Overlay',
      composite: 'مركّب Composite',
    },
  },
  studio: {
    eyebrow: 'Aurora Craft · أطر متعددة متزامنة · 9 لغات + دعم RTL كامل',
    titleStart: 'لغة تصميم أورورا واحدة، ',
    titleAccent: 'تعمل أصلياً عبر جميع الأطر',
    desc: 'مبنية على @magic-scope/tokens (28 سمة OKLCH) و @magic-scope/styles (خصائص منطقية لـ RTL) و @magic-scope/core (22 محركاً و 9 لغات i18n) و @magic-scope/browser (34 واجهة ويب للحاسوب والجوال) مع توافق كامل بين React و Vue 3 و Web Components.',
    compare: 'مقارنة الأطر الثلاثة',
  },
  doc: {
    propsFromSource: 'مستخرجة من المصدر ✓',
    demoHeading: 'العرض التفاعلي Demo',
    vpFull: 'مرن',
    vpTablet: 'لوحي 768',
    vpMobile: 'جوال 390',
    controls: 'الخصائص',
    reset: 'إعادة ضبط',
    examples: 'أمثلة حية',
    examplesMultiTag: 'توافق كامل React · Vue 3 · Web Components ✓',
    examplesSingleTag: 'مصدر حي ✓',
    exampleLiveMulti: 'عرض حي · شيفرة React و Vue 3 و Web Components',
    exampleLiveSingle: 'عرض حي + ملف المصدر الحقيقي',
    props: 'الخصائص Props (مستخرجة من TS)',
    colName: 'الاسم',
    colType: 'النوع',
    colDefault: 'الافتراضي',
    colDesc: 'الوصف',
    required: 'مطلوب',
    eventsHeading: 'الأحداث Events',
    ownEventsSuffix: 'خاص بالمكوّن',
    paramsLabel: 'المعاملات',
    nativeEventsPrefix: '+ يمرّر جميع أحداث العنصر الأصلي',
    nativeEventsSuffix:
      'القياسية (React onClick / Vue 3 @click / Web Components addEventListener) — الدليل الكامل في',
    commonEventsLink: 'الأحداث المشتركة ←',
    localeBadge: 'دعم 9 لغات و RTL مفعّل',
  },
  code: {
    headless: 'JS صافي / النواة',
    server: 'خادم Node / MCP',
    copy: 'نسخ',
    copied: 'تم النسخ ✓',
    expand: 'عرض الشيفرة ▼',
    collapse: 'إخفاء الشيفرة ▲',
  },
};

const DICT: Record<string, ShowcaseText> = {
  'zh-CN': ZH_CN,
  'zh-TW': ZH_TW,
  'en-US': EN_US,
  'ja-JP': JA_JP,
  'ko-KR': KO_KR,
  'es-ES': ES_ES,
  'fr-FR': FR_FR,
  'de-DE': DE_DE,
  'ar-SA': AR_SA,
};

/** 按当前 locale（支持 BCP-47 别名回退）获取展示站外壳文案。 */
export function getShowcaseText(locale: string): ShowcaseText {
  const canonical = getLocale(locale)?.locale ?? 'zh-CN';
  return DICT[canonical] ?? EN_US;
}

/** 获取语言缩写短码（用于在窄屏顶栏展示）。 */
export function shortLocaleCode(locale: string): string {
  const canonical = getLocale(locale)?.locale ?? locale;
  switch (canonical) {
    case 'zh-CN':
      return '简中';
    case 'zh-TW':
      return '繁中';
    case 'en-US':
      return 'EN';
    case 'ja-JP':
      return '日本語';
    case 'ko-KR':
      return '한국어';
    case 'es-ES':
      return 'ES';
    case 'fr-FR':
      return 'FR';
    case 'de-DE':
      return 'DE';
    case 'ar-SA':
      return 'العربية';
    default:
      return canonical.split('-')[0]?.toUpperCase() ?? 'ZH';
  }
}
