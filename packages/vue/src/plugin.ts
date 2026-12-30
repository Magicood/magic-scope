import { applyDocumentLocale } from '@magic-scope/core';
import {
  applyTheme,
  type Density,
  type FxPref,
  type MotionPref,
  registerProperties,
  setDensity,
  setFx,
  setMotion,
  type ThemeContract,
} from '@magic-scope/tokens';
import { arcaneDark } from '@magic-scope/tokens/themes';
import type { App, Plugin } from 'vue';
import { Button, ButtonGroup, CopyButton, Link, Toggle } from './components/actions';
import {
  CalendarScheduler,
  FileUploadManager,
  FormDesigner,
  HardwareBridge,
  OpfsDrive,
  RealtimeCollabHub,
} from './components/batch3';
import {
  CapabilityMatrix,
  EyeDropper,
  NativeShareButton,
  PipWindow,
  ScreenRecorder,
  TabSyncBadge,
  VoiceInput,
  WakeLockSwitch,
} from './components/browser';
import { ConfigProvider } from './components/ConfigProvider';
import {
  DeviceTelemetry,
  GanttTimeline,
  IdlePresenceDetector,
  JsonInspector,
  QueryBuilder,
  RichTextComposer,
  WebCryptoVault,
} from './components/composite';
import * as DataParity from './components/dataParity';
import {
  Avatar,
  Badge,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CardTitle,
  Divider,
  Empty,
  Kbd,
  Statistic,
  Tag,
} from './components/display';
import {
  Blockquote,
  Code,
  Collapsible,
  Descriptions,
  Flex,
  Heading,
  Label,
  Mark,
  Paragraph,
  Rate,
  Result,
  Spin,
  Stack,
  Steps,
  Text,
  Timeline,
} from './components/extended';
import { Alert, Dialog, Drawer, Progress, Skeleton, Spinner, Toaster } from './components/feedback';
import * as FormsParity from './components/formsParity';
import {
  Checkbox,
  CheckboxGroup,
  Input,
  NumberInput,
  Radio,
  RadioGroup,
  Select,
  Slider,
  Switch,
  Textarea,
} from './components/inputs';
import * as LayoutParity from './components/layoutParity';
import {
  Accordion,
  Breadcrumb,
  Pagination,
  Popover,
  Segmented,
  Tabs,
  Tooltip,
} from './components/navigation';
import * as NavOverlayParity from './components/navOverlayParity';
import { Reveal, vReveal } from './components/Reveal';
import { DataGrid, DiffViewer, FlowCanvas, KanbanBoard } from './components/scenarios';
import { MessagesProvider } from './i18n';

export interface MagicScopeVueOptions {
  /** 自动注入主题变量(默认不覆盖外部已应用的主题;传入 ThemeContract 或 true 启用)。 */
  theme?: ThemeContract | boolean | undefined;
  density?: Density | undefined;
  motion?: MotionPref | undefined;
  fx?: FxPref | undefined;
  /** 全局初始语言（如 'zh-CN' / 'en-US' / 'ja-JP' / 'ko-KR' / 'ar-SA'）。 */
  locale?: string | undefined;
  /** 注册全局组件时的前缀(默认 'Ms',如 `<MsButton>`)。 */
  prefix?: string | undefined;
}

const ALL_COMPONENTS = {
  Accordion,
  Alert,
  Avatar,
  Badge,
  Blockquote,
  Breadcrumb,
  Button,
  ButtonGroup,
  CalendarScheduler,
  CapabilityMatrix,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  CheckboxGroup,
  Code,
  Collapsible,
  ConfigProvider,
  CopyButton,
  DataGrid,
  Descriptions,
  DeviceTelemetry,
  Dialog,
  DiffViewer,
  Divider,
  Drawer,
  Empty,
  EyeDropper,
  FileUploadManager,
  Flex,
  FlowCanvas,
  FormDesigner,
  GanttTimeline,
  HardwareBridge,
  Heading,
  IdlePresenceDetector,
  Input,
  JsonInspector,
  KanbanBoard,
  Kbd,
  Label,
  Link,
  Mark,
  MessagesProvider,
  NativeShareButton,
  NumberInput,
  OpfsDrive,
  Pagination,
  Paragraph,
  PipWindow,
  Popover,
  Progress,
  QueryBuilder,
  Radio,
  RadioGroup,
  Rate,
  RealtimeCollabHub,
  Result,
  Reveal,
  RichTextComposer,
  ScreenRecorder,
  Segmented,
  Select,
  Skeleton,
  Slider,
  Spin,
  Spinner,
  Stack,
  Statistic,
  Steps,
  Switch,
  TabSyncBadge,
  Tabs,
  Tag,
  Text,
  Textarea,
  Timeline,
  Toaster,
  Toggle,
  Tooltip,
  VoiceInput,
  WakeLockSwitch,
  WebCryptoVault,
  ...LayoutParity,
  ...FormsParity,
  ...DataParity,
  ...NavOverlayParity,
};

/** Vue 3 插件入口：`app.use(MagicScope, { theme: arcaneDark })`。 */
export const MagicScope: Plugin<[MagicScopeVueOptions?]> = {
  install(app: App, options: MagicScopeVueOptions = {}) {
    const prefix = options.prefix ?? 'Ms';
    for (const [name, comp] of Object.entries(ALL_COMPONENTS)) {
      app.component(`${prefix}${name}`, comp);
    }
    app.directive('reveal', vReveal);

    if (typeof document !== 'undefined') {
      if (options.theme) {
        registerProperties();
        applyTheme(options.theme === true ? arcaneDark : options.theme);
      }
      if (options.density) setDensity(options.density);
      if (options.motion) setMotion(options.motion);
      if (options.fx) setFx(options.fx);
      if (options.locale) applyDocumentLocale(options.locale);
    }
  },
};
