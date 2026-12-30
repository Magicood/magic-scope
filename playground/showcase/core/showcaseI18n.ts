import { getLocale } from '@magic-scope/core';

export interface ShowcaseText {
  nav: {
    studio: string;
    ai: string;
    theme: string;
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
    controls: string;
    reset: string;
    examples: string;
    props: string;
    localeBadge: string;
  };
}

const ZH_CN: ShowcaseText = {
  nav: {
    studio: '工作台',
    ai: '✦ AI 编排',
    theme: '主题',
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
      inputs: '表单输入 Inputs',
      'data-display': '数据展示 Data Display',
      feedback: '反馈 Feedback',
      navigation: '导航 Navigation',
      overlays: '浮层 Overlays',
      primitives: '基础设施 Primitives',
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
    controls: '参数',
    reset: '重置',
    examples: '示例 Examples',
    props: '参数 Props（自动抽取自 TS）',
    localeBadge: '已联动 9 语种 i18n',
  },
};

const ZH_TW: ShowcaseText = {
  nav: {
    studio: '工作台',
    ai: '✦ AI 編排',
    theme: '主題',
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
      inputs: '表單輸入 Inputs',
      'data-display': '資料展示 Data Display',
      feedback: '回饋 Feedback',
      navigation: '導覽 Navigation',
      overlays: '浮層 Overlays',
      primitives: '基礎設施 Primitives',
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
    controls: '參數',
    reset: '重設',
    examples: '範例 Examples',
    props: '參數 Props（自動擷取自 TS）',
    localeBadge: '已連動 9 語系 i18n',
  },
};

const EN_US: ShowcaseText = {
  nav: {
    studio: 'Studio',
    ai: '✦ AI Studio',
    theme: 'Themes',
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
      inputs: 'Forms & Inputs',
      'data-display': 'Data Display',
      feedback: 'Feedback',
      navigation: 'Navigation',
      overlays: 'Overlays',
      primitives: 'Primitives',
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
    controls: 'Controls',
    reset: 'Reset',
    examples: 'Examples',
    props: 'Props (Extracted from TypeScript)',
    localeBadge: '9-Locale i18n Active',
  },
};

const JA_JP: ShowcaseText = {
  nav: {
    studio: 'スタジオ',
    ai: '✦ AI 構成',
    theme: 'テーマ',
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
      inputs: 'フォーム入力 Inputs',
      'data-display': 'データ表示 Data Display',
      feedback: 'フィードバック Feedback',
      navigation: 'ナビゲーション Navigation',
      overlays: 'オーバーレイ Overlays',
      primitives: '基盤 Primitives',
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
    controls: 'プロパティ',
    reset: 'リセット',
    examples: '使用例 Examples',
    props: 'Props（TypeScript 自動抽出）',
    localeBadge: '9 言語 i18n 連動中',
  },
};

const KO_KR: ShowcaseText = {
  nav: {
    studio: '스튜디오',
    ai: '✦ AI 편성',
    theme: '테마',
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
      inputs: '폼 입력 Inputs',
      'data-display': '데이터 표시 Data Display',
      feedback: '피드백 Feedback',
      navigation: '내비게이션 Navigation',
      overlays: '오버레이 Overlays',
      primitives: '인프라 Primitives',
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
    controls: '속성 제어',
    reset: '초기화',
    examples: '예제 Examples',
    props: 'Props (TS 자동 추출)',
    localeBadge: '9개 언어 i18n 활성',
  },
};

const ES_ES: ShowcaseText = {
  nav: {
    studio: 'Estudio',
    ai: '✦ Estudio IA',
    theme: 'Temas',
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
      inputs: 'Formularios',
      'data-display': 'Datos',
      feedback: 'Feedback',
      navigation: 'Navegación',
      overlays: 'Capas',
      primitives: 'Primitivas',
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
    controls: 'Controles',
    reset: 'Restablecer',
    examples: 'Ejemplos',
    props: 'Props (Extraídos de TS)',
    localeBadge: 'i18n de 9 idiomas activo',
  },
};

const FR_FR: ShowcaseText = {
  nav: {
    studio: 'Studio',
    ai: '✦ Studio IA',
    theme: 'Thèmes',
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
      inputs: 'Formulaires',
      'data-display': 'Données',
      feedback: 'Retours',
      navigation: 'Navigation',
      overlays: 'Superpositions',
      primitives: 'Primitives',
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
    controls: 'Contrôles',
    reset: 'Réinitialiser',
    examples: 'Exemples',
    props: 'Props (Extrait de TS)',
    localeBadge: 'i18n 9 langues actif',
  },
};

const DE_DE: ShowcaseText = {
  nav: {
    studio: 'Studio',
    ai: '✦ KI-Studio',
    theme: 'Themes',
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
      inputs: 'Formulare',
      'data-display': 'Datenanzeige',
      feedback: 'Feedback',
      navigation: 'Navigation',
      overlays: 'Overlays',
      primitives: 'Grundlagen',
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
    controls: 'Parameter',
    reset: 'Zurücksetzen',
    examples: 'Beispiele',
    props: 'Props (Aus TS extrahiert)',
    localeBadge: '9-Sprachen-i18n aktiv',
  },
};

const AR_SA: ShowcaseText = {
  nav: {
    studio: 'الاستوديو',
    ai: '✦ تنسيق AI',
    theme: 'السمات',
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
      inputs: 'الإدخال Inputs',
      'data-display': 'عرض البيانات Data Display',
      feedback: 'التنبيهات Feedback',
      navigation: 'التنقل Navigation',
      overlays: 'الطبقات Overlays',
      primitives: 'الأساسيات Primitives',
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
    controls: 'الخصائص',
    reset: 'إعادة ضبط',
    examples: 'أمثلة حية',
    props: 'الخصائص Props (مستخرجة من TS)',
    localeBadge: 'دعم 9 لغات و RTL مفعّل',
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
