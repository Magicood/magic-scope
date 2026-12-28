import { cx } from '@magic-scope/core';
import { defineComponent, h, type PropType, ref } from 'vue';

export const Table = defineComponent({
  name: 'MsTable',
  props: {
    columns: {
      type: Array as PropType<
        ReadonlyArray<{
          key: string;
          title?: string;
          header?: string;
          align?: 'start' | 'center' | 'end';
        }>
      >,
      default: () => [
        { key: 'name', header: '成员' },
        { key: 'team', header: '团队' },
        { key: 'tasks', header: '任务数', align: 'end' as const },
      ],
    },
    rows: {
      type: Array as PropType<ReadonlyArray<Record<string, unknown>>>,
      default: () => [
        { name: 'Mira Chen', team: '产品', tasks: 3 },
        { name: 'Jonas Park', team: '研发', tasks: 7 },
        { name: 'Ann Lee', team: '设计', tasks: 5 },
      ],
    },
    data: {
      type: Array as PropType<ReadonlyArray<Record<string, unknown>>>,
      default: undefined,
    },
    stripe: { type: Boolean, default: false },
    striped: { type: Boolean, default: undefined },
    hoverable: { type: Boolean, default: true },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    tone: { type: String, default: 'primary' },
  },
  setup(props, { attrs }) {
    return () => {
      const list = props.data ?? props.rows;
      const isStripe = props.striped ?? props.stripe;
      return h(
        'div',
        {
          ...attrs,
          class: [
            cx(
              'ms-table-wrap',
              `ms-tone-${props.tone}`,
              props.size !== 'md' && `ms-table-wrap--${props.size}`,
              isStripe && 'ms-table-wrap--stripe',
              props.hoverable && 'ms-table-wrap--hoverable',
            ),
            attrs.class,
          ],
        },
        [
          h('table', { class: 'ms-table' }, [
            h('thead', { class: 'ms-table__head' }, [
              h(
                'tr',
                { class: 'ms-table__row' },
                props.columns.map((c) =>
                  h(
                    'th',
                    {
                      key: c.key,
                      class: cx(
                        'ms-table__th',
                        c.align && c.align !== 'start' && `ms-table__th--${c.align}`,
                      ),
                    },
                    c.header ?? c.title ?? c.key,
                  ),
                ),
              ),
            ]),
            h(
              'tbody',
              { class: 'ms-table__body' },
              list.map((r, idx) =>
                h(
                  'tr',
                  { key: idx, class: 'ms-table__row ms-table__row--data' },
                  props.columns.map((c) =>
                    h(
                      'td',
                      {
                        key: c.key,
                        'data-label': c.header ?? c.title ?? c.key,
                        class: cx(
                          'ms-table__td',
                          c.align && c.align !== 'start' && `ms-table__td--${c.align}`,
                        ),
                      },
                      String(r[c.key] ?? ''),
                    ),
                  ),
                ),
              ),
            ),
          ]),
        ],
      );
    };
  },
});

export interface VueTreeNode {
  id: string;
  label: string;
  children?: ReadonlyArray<VueTreeNode>;
}

export const Tree = defineComponent({
  name: 'MsTree',
  props: {
    nodes: {
      type: Array as PropType<ReadonlyArray<VueTreeNode>>,
      default: () => [
        {
          id: 'packages',
          label: 'packages/',
          children: [
            { id: 'tokens', label: 'tokens (12 OKLCH)' },
            { id: 'core', label: 'core (14 场景引擎)' },
            { id: 'mcp', label: 'mcp (JSON-RPC 2.0)' },
          ],
        },
      ],
    },
  },
  emits: ['select'],
  setup(props, { emit }) {
    const expanded = ref(new Set<string>(['packages']));
    const selected = ref('tokens');
    const renderNodes = (list: ReadonlyArray<VueTreeNode>, depth: number): ReturnType<typeof h>[] =>
      list.flatMap((n) => {
        const hasKids = Boolean(n.children?.length);
        const isOpen = expanded.value.has(n.id);
        const row = h(
          'div',
          {
            key: n.id,
            class: cx('ms-tree__node', selected.value === n.id && 'ms-tree__node--selected'),
            style: { paddingInlineStart: `${depth * 1.1}rem` },
          },
          [
            h(
              'button',
              {
                type: 'button',
                class: cx('ms-tree__toggle', !hasKids && 'ms-tree__toggle--leaf'),
                onClick: () => {
                  if (hasKids) {
                    const next = new Set(expanded.value);
                    if (next.has(n.id)) next.delete(n.id);
                    else next.add(n.id);
                    expanded.value = next;
                  }
                  selected.value = n.id;
                  emit('select', n.id);
                },
              },
              hasKids ? (isOpen ? '▾' : '▸') : '•',
            ),
            h('span', null, n.label),
          ],
        );
        return hasKids && isOpen ? [row, ...renderNodes(n.children ?? [], depth + 1)] : [row];
      });
    return () =>
      h('div', { class: 'ms-tree ms-tree--line', role: 'tree' }, renderNodes(props.nodes, 0));
  },
});

export const Carousel = defineComponent({
  name: 'MsCarousel',
  props: {
    slides: {
      type: Array as PropType<ReadonlyArray<{ title: string; subtitle: string }>>,
      default: () => [
        { title: 'Aurora Craft 极光工艺', subtitle: '12 套 OKLCH 主题平滑换肤' },
        { title: '三框架 94/94 同源', subtitle: 'React · Vue 3 · Web Components' },
        { title: '全栈后端 & 独立 MCP', subtitle: '分片秒传 · SSE · AI 工具协议' },
      ],
    },
  },
  setup(props) {
    const index = ref(0);
    const step = (delta: number) => {
      index.value = (index.value + delta + props.slides.length) % props.slides.length;
    };
    return () => {
      const cur = props.slides[index.value];
      return h('div', { class: 'ms-carousel ms-carousel--slide' }, [
        h(
          'div',
          { class: 'ms-carousel__viewport', style: { padding: '2rem 3rem', textAlign: 'center' } },
          [
            h('div', { class: 'ms-carousel__slide' }, [
              h('strong', null, cur?.title ?? ''),
              h('p', { style: { margin: '0.4rem 0 0', opacity: 0.78 } }, cur?.subtitle ?? ''),
            ]),
          ],
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'ms-carousel__arrow ms-carousel__arrow--prev',
            onClick: () => step(-1),
          },
          '‹',
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'ms-carousel__arrow ms-carousel__arrow--next',
            onClick: () => step(1),
          },
          '›',
        ),
        h(
          'div',
          { class: 'ms-carousel__dots' },
          props.slides.map((s, i) =>
            h('button', {
              key: s.title,
              type: 'button',
              class: cx('ms-carousel__dot', i === index.value && 'ms-carousel__dot--active'),
              'aria-label': `切换到第 ${i + 1} 页`,
              onClick: () => {
                index.value = i;
              },
            }),
          ),
        ),
      ]);
    };
  },
});

export const Image = defineComponent({
  name: 'MsImage',
  props: {
    src: {
      type: String,
      default:
        'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%25" stop-color="%238B5CF6"/><stop offset="100%25" stop-color="%230EA5E9"/></linearGradient></defs><rect width="320" height="180" fill="url(%23g)"/><text x="24" y="100" fill="white" font-size="20" font-family="sans-serif">magic-scope Image</text></svg>',
    },
    alt: { type: String, default: '极光图像预览' },
    rounded: { type: String as PropType<'sm' | 'md' | 'lg' | 'xl'>, default: 'lg' },
  },
  setup(props) {
    return () =>
      h('div', { class: cx('ms-image', `ms-image--rounded-${props.rounded}`) }, [
        h('img', {
          src: props.src,
          alt: props.alt,
          class: 'ms-image__img ms-image__img--loaded ms-image__img--fit-cover',
        }),
      ]);
  },
});

export const Tour = defineComponent({
  name: 'MsTour',
  props: {
    steps: {
      type: Array as PropType<ReadonlyArray<{ title: string; description: string }>>,
      default: () => [
        { title: '选择框架', description: '在 React / Vue 3 / Web Components 之间无缝切换' },
        { title: '调节极光主题', description: '配色 × 明暗 × 密度 × 动效四维正交' },
        { title: '接入 MCP 服务', description: '外部 AI 工具直连组件规范与代码审计' },
      ],
    },
  },
  setup(props) {
    const step = ref(0);
    return () => {
      const cur = props.steps[step.value];
      return h(
        'div',
        { class: 'ms-tour__card', style: { position: 'relative', maxInlineSize: '22rem' } },
        [
          h('div', { class: 'ms-tour__title' }, cur?.title ?? ''),
          h('p', { class: 'ms-tour__desc' }, cur?.description ?? ''),
          h('div', { class: 'ms-tour__footer' }, [
            h('span', { class: 'ms-tour__counter' }, `${step.value + 1} / ${props.steps.length}`),
            h('div', { style: { display: 'flex', gap: '0.4rem' } }, [
              h(
                'button',
                {
                  type: 'button',
                  class: 'ms-button ms-button--outline ms-button--sm',
                  disabled: step.value === 0,
                  onClick: () => {
                    step.value = Math.max(0, step.value - 1);
                  },
                },
                '上一步',
              ),
              h(
                'button',
                {
                  type: 'button',
                  class: 'ms-button ms-button--solid ms-button--sm ms-tone-primary',
                  onClick: () => {
                    step.value = (step.value + 1) % props.steps.length;
                  },
                },
                step.value === props.steps.length - 1 ? '重新开始' : '下一步',
              ),
            ]),
          ]),
        ],
      );
    };
  },
});
