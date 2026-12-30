import { defineConfig } from 'vitepress';
// 侧栏由 pnpm gen:docs 从展示站 meta + manifest 生成(docs 真相源化,勿手改)。
import sidebar from './sidebar.generated.json';

export default defineConfig({
  // Pages 部署在子路径(如 /magic-scope/docs/)下时由 CI 注入;本地 dev 保持 '/'
  base: process.env.DOCS_BASE ?? '/',
  title: 'magic-scope',
  description: '100% 自研多框架极光 UI 组件库 · React / Vue 3 / Web Components',
  // previews/ 是被组件页 @include 的手写预览部件,不单独成页。
  srcExclude: ['previews/**'],
  themeConfig: {
    nav: [
      { text: '快速上手', link: '/getting-started' },
      { text: '组件总览', link: '/' },
      { text: '自研图标', link: '/icons' },
      { text: '场景引擎', link: '/scenarios' },
      { text: '浏览器与移动端', link: '/browser-capabilities' },
      { text: '本地定制二开', link: '/customization' },
      { text: '国际化 i18n', link: '/i18n' },
      { text: '多端适配', link: '/responsive' },
      { text: '交互展示站', link: 'https://magicood.github.io/magic-scope/' },
    ],
    sidebar,
    socialLinks: [{ icon: 'github', link: 'https://github.com/Magicood/magic-scope' }],
  },
});
