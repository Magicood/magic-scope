import { createSyntheticSampleImageBlob } from '@magic-scope/browser';
import {
  type CommandWorkbenchItem,
  CROP_FILTER_CSS,
  type CropAspectPreset,
  type CropFilterPreset,
  type CropRect,
  createWorkbenchStore,
  filterCommands,
  fitCropRectToAspect,
  rotateClockwise,
  type WorkbenchLayoutNode,
} from '@magic-scope/core';
import { computed, defineComponent, h, onMounted, type PropType, ref } from 'vue';

/* —— SplitWorkbench (Vue 3) —— */
export const SplitWorkbench = defineComponent({
  name: 'MsSplitWorkbench',
  props: {
    initialRoot: { type: Object as PropType<WorkbenchLayoutNode>, required: true },
  },
  setup(props) {
    const store = createWorkbenchStore(props.initialRoot);
    const root = ref<WorkbenchLayoutNode>(store.getState().root);
    const maximized = ref<string | null>(store.getState().maximizedPaneId);
    const sync = () => {
      const s = store.getState();
      root.value = s.root;
      maximized.value = s.maximizedPaneId;
    };

    const renderNode = (node: WorkbenchLayoutNode): ReturnType<typeof h> => {
      if (node.kind === 'split') {
        return h(
          'div',
          {
            key: node.id,
            class: ['ms-workbench__split', `ms-workbench__split--${node.direction}`],
          },
          [
            h('div', { class: 'ms-workbench__branch', style: { flex: `${node.ratio} 1 0` } }, [
              renderNode(node.first),
            ]),
            h('div', { class: 'ms-workbench__divider', 'aria-hidden': 'true' }),
            h('div', { class: 'ms-workbench__branch', style: { flex: `${1 - node.ratio} 1 0` } }, [
              renderNode(node.second),
            ]),
          ],
        );
      }
      const active = node.tabs.find((t) => t.id === node.activeTabId) ?? node.tabs[0];
      return h('section', { key: node.id, class: 'ms-workbench__pane' }, [
        h('div', { class: 'ms-workbench__tabbar' }, [
          h(
            'div',
            { class: 'ms-workbench__tabs' },
            node.tabs.map((tab) =>
              h(
                'button',
                {
                  key: tab.id,
                  type: 'button',
                  class: 'ms-workbench__tab',
                  'data-active': tab.id === active?.id ? '' : undefined,
                  onClick: () => {
                    store.selectTab(node.id, tab.id);
                    sync();
                  },
                },
                tab.title,
              ),
            ),
          ),
          h('div', { class: 'ms-workbench__pane-actions' }, [
            h(
              'button',
              {
                type: 'button',
                class: 'ms-workbench__icon-btn',
                onClick: () => {
                  store.splitPane(node.id, 'horizontal', {
                    id: `vt-${Date.now()}`,
                    title: '新左右面板',
                    contentKey: 'new',
                  });
                  sync();
                },
              },
              '左右拆',
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-workbench__icon-btn',
                onClick: () => {
                  store.splitPane(node.id, 'vertical', {
                    id: `vt-${Date.now()}`,
                    title: '新上下面板',
                    contentKey: 'new',
                  });
                  sync();
                },
              },
              '上下拆',
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-workbench__icon-btn',
                onClick: () => {
                  store.toggleMaximize(node.id);
                  sync();
                },
              },
              maximized.value === node.id ? '还原' : '最大化',
            ),
          ]),
        ]),
        h('div', { class: 'ms-workbench__content' }, [
          h(
            'pre',
            { class: 'sc-code' },
            `// Vue 3 二叉树递归分屏面板：${active?.title ?? '空标签'}\n// 支持无限左右/上下拆屏与最大化聚焦`,
          ),
        ]),
      ]);
    };

    return () => h('div', { class: 'ms-workbench' }, [renderNode(root.value)]);
  },
});

/* —— ImageCropper (Vue 3) —— */
export const ImageCropper = defineComponent({
  name: 'MsImageCropper',
  props: {
    initialImageUrl: { type: String, default: '' },
    defaultAspect: { type: String as PropType<CropAspectPreset>, default: '16:9' },
  },
  emits: ['export'],
  setup(props, { emit }) {
    const srcUrl = ref(props.initialImageUrl);
    const aspect = ref<CropAspectPreset>(props.defaultAspect);
    const rect = ref<CropRect>({ x: 0.12, y: 0.12, width: 0.76, height: 0.72 });
    const rotation = ref<0 | 90 | 180 | 270>(0);
    const filter = ref<CropFilterPreset>('none');
    const status = ref('内置 1200×720 合成样图，支持比例裁切、旋转与滤镜实时预览');

    onMounted(async () => {
      if (props.initialImageUrl) return;
      try {
        const blob = await createSyntheticSampleImageBlob(1200, 720);
        srcUrl.value = URL.createObjectURL(blob);
      } catch {
        /* jsdom */
      }
    });

    const aspects: readonly CropAspectPreset[] = ['free', '1:1', '16:9', '4:3'];
    const filters: readonly { id: CropFilterPreset; label: string }[] = [
      { id: 'none', label: '原片' },
      { id: 'vivid', label: '鲜明' },
      { id: 'mono', label: '黑白' },
      { id: 'warm', label: '暖调' },
      { id: 'cool', label: '冷调' },
    ];

    return () =>
      h('section', { class: 'ms-cropper' }, [
        h('div', { class: 'ms-cropper__toolbar' }, [
          h('div', { class: 'ms-cropper__group' }, [
            ...aspects.map((a) =>
              h(
                'button',
                {
                  key: a,
                  type: 'button',
                  class: 'ms-cropper__btn',
                  'data-active': aspect.value === a ? '' : undefined,
                  onClick: () => {
                    aspect.value = a;
                    rect.value = fitCropRectToAspect(a, 1200, 720);
                  },
                },
                a,
              ),
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-cropper__btn',
                onClick: () => {
                  rotation.value = rotateClockwise(rotation.value);
                },
              },
              `旋转 ${rotation.value}°`,
            ),
          ]),
          h('div', { class: 'ms-cropper__group' }, [
            ...filters.map((f) =>
              h(
                'button',
                {
                  key: f.id,
                  type: 'button',
                  class: 'ms-cropper__btn',
                  'data-active': filter.value === f.id ? '' : undefined,
                  onClick: () => {
                    filter.value = f.id;
                  },
                },
                f.label,
              ),
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'ms-cropper__btn ms-cropper__btn--primary',
                onClick: () => {
                  status.value = `已导出裁剪参数：比例 ${aspect.value} · 旋转 ${rotation.value}° · 滤镜 ${filter.value}`;
                  emit('export', srcUrl.value);
                },
              },
              '导出裁剪图',
            ),
          ]),
        ]),
        h('div', { class: 'ms-cropper__stage' }, [
          srcUrl.value
            ? h('img', {
                src: srcUrl.value,
                alt: 'Vue 3 裁剪画布',
                class: 'ms-cropper__source-img',
                style: {
                  transform: `rotate(${rotation.value}deg)`,
                  filter: CROP_FILTER_CSS[filter.value],
                },
              })
            : null,
          h('div', {
            class: 'ms-cropper__box',
            style: {
              insetInlineStart: `${rect.value.x * 100}%`,
              insetBlockStart: `${rect.value.y * 100}%`,
              inlineSize: `${rect.value.width * 100}%`,
              blockSize: `${rect.value.height * 100}%`,
            },
          }),
        ]),
        h('p', { class: 'ms-browser-sub' }, status.value),
      ]);
  },
});

/* —— CommandWorkbench (Vue 3 内联命令检索台) —— */
export const CommandWorkbench = defineComponent({
  name: 'MsCommandWorkbench',
  props: {
    items: { type: Array as PropType<readonly CommandWorkbenchItem[]>, default: () => [] },
  },
  emits: ['select'],
  setup(props, { emit }) {
    const query = ref('');
    const results = computed(() => filterCommands(props.items, query.value));
    const lastHit = ref('输入关键词体验字符级模糊匹配（如 grid / theme / ai）');

    return () =>
      h('section', { class: 'ms-cmd-wb', style: { inlineSize: '100%' } }, [
        h('div', { class: 'ms-cmd-wb__header' }, [
          h('input', {
            type: 'search',
            class: 'ms-cmd-wb__input',
            value: query.value,
            placeholder: '⌘K 检索组件、主题家族或场景命令…',
            onInput: (e: Event) => {
              query.value = (e.target as HTMLInputElement).value;
            },
          }),
          h('span', { class: 'ms-browser-sub' }, lastHit.value),
        ]),
        h(
          'div',
          { class: 'ms-cmd-wb__list' },
          results.value.slice(0, 8).map((r, i) =>
            h(
              'button',
              {
                key: r.item.id,
                type: 'button',
                class: 'ms-cmd-wb__item',
                'data-active': i === 0 ? '' : undefined,
                onClick: () => {
                  lastHit.value = `已触发：${r.item.label}`;
                  r.item.onSelect?.();
                  emit('select', r.item);
                },
              },
              [
                h('div', { class: 'ms-cmd-wb__item-main' }, [
                  h('span', { class: 'ms-cmd-wb__item-label' }, r.item.label),
                  r.item.group ? h('span', { class: 'ms-cmd-wb__item-desc' }, r.item.group) : null,
                ]),
                h('span', { class: 'ms-cmd-wb__keys' }, '↵'),
              ],
            ),
          ),
        ),
      ]);
  },
});
