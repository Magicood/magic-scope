/**
 * @magic-scope/vue — Vue 3 官方组件包。
 * 基于 @magic-scope/core 无头内核 + @magic-scope/styles 共享样式真源 + @magic-scope/tokens 主题引擎。
 */
export const version = '0.1.0';

export * from './components/actions';
export * from './components/batch3';
export * from './components/browser';
export * from './components/browserMobile';
export * from './components/browserParity';
export * from './components/businessComposites';
export * from './components/ConfigProvider';
export * from './components/charts';
export * from './components/composite';
export * from './components/dataParity';
export * from './components/display';
export * from './components/enterpriseScenarios';
export * from './components/extended';
export * from './components/feedback';
export * from './components/feedComposite';
export * from './components/formsParity';
export * from './components/inputs';
export * from './components/layoutParity';
export * from './components/navigation';
export * from './components/navOverlayParity';
export * from './components/Reveal';
export * from './components/scenarios';
export * from './components/scenariosParity';
export { useCoreStore } from './composables/useCoreStore';
export {
  applyDocumentLocale,
  detectBrowserLocale,
  getLocale,
  type LocalePack,
  listLocalePacks,
  listLocales,
  MessagesProvider,
  provideMessages,
  registerLocale,
  setActiveLocale,
  type TextDirection,
  type TranslateFn,
  useLocale,
  useMessages,
} from './i18n';
export { MagicScope, type MagicScopeVueOptions } from './plugin';
