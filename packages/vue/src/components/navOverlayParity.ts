import { cx } from '@magic-scope/core';
import { defineComponent, h, type PropType, ref } from 'vue';

export const Affix = defineComponent({
  name: 'MsAffix',
  props: {
    offsetTop: { type: Number, default: 12 },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'div',
        {
          class: 'ms-affix',
          style: { position: 'sticky', insetBlockStart: `${props.offsetTop}px` },
        },
        [h('div', { class: 'ms-affix__content' }, slots.default?.() ?? '固定吸附条')],
      );
  },
});

export const Anchor = defineComponent({
  name: 'MsAnchor',
  props: {
    items: {
      type: Array as PropType<ReadonlyArray<{ href: string; title: string }>>,
      default: () => [
        { href: '#intro', title: '设计理念' },
        { href: '#tokens', title: 'OKLCH 令牌' },
        { href: '#mcp', title: 'MCP 协议接入' },
      ],
    },
  },
  setup(props) {
    const active = ref(props.items[0]?.href ?? '');
    return () =>
      h('nav', { class: 'ms-anchor ms-anchor--md' }, [
        h(
          'ul',
          { class: 'ms-anchor__list' },
          props.items.map((item) =>
            h('li', { key: item.href, class: 'ms-anchor__item' }, [
              h(
                'a',
                {
                  href: item.href,
                  class: cx(
                    'ms-anchor__link',
                    active.value === item.href && 'ms-anchor__link--active',
                  ),
                  onClick: (e: Event) => {
                    e.preventDefault();
                    active.value = item.href;
                  },
                },
                [h('span', { class: 'ms-anchor__link-text' }, item.title)],
              ),
            ]),
          ),
        ),
      ]);
  },
});

export const BackTop = defineComponent({
  name: 'MsBackTop',
  props: {
    square: { type: Boolean, default: false },
  },
  setup(props) {
    return () =>
      h(
        'button',
        {
          type: 'button',
          class: cx('ms-back-top', props.square && 'ms-back-top--square'),
          style: { position: 'static' },
          'aria-label': '返回顶部',
          onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
        },
        [h('span', { class: 'ms-back-top__icon' }, '↑')],
      );
  },
});

export const FloatButton = defineComponent({
  name: 'MsFloatButton',
  props: {
    icon: { type: String, default: '✦' },
    description: { type: String, default: undefined },
    tone: { type: String, default: 'primary' },
  },
  emits: ['click'],
  setup(props, { emit }) {
    return () =>
      h(
        'button',
        {
          type: 'button',
          class: cx(
            'ms-float-button',
            'ms-float-button--primary',
            props.description && 'ms-float-button--with-text',
            `ms-tone-${props.tone}`,
          ),
          style: { position: 'static' },
          onClick: () => emit('click'),
        },
        [
          h('span', { class: 'ms-float-button__body' }, [
            h('span', { class: 'ms-float-button__icon' }, props.icon),
            props.description
              ? h('span', { class: 'ms-float-button__description' }, props.description)
              : null,
          ]),
        ],
      );
  },
});

export const Command = defineComponent({
  name: 'MsCommand',
  props: {
    items: {
      type: Array as PropType<ReadonlyArray<{ id: string; label: string; shortcut?: string }>>,
      default: () => [
        { id: 'theme', label: '切换极光暗色主题', shortcut: '⌘T' },
        { id: 'mcp', label: '打开 MCP 协议台', shortcut: '⌘M' },
        { id: 'upload', label: '测试分片秒传', shortcut: '⌘U' },
      ],
    },
  },
  emits: ['select'],
  setup(props, { emit }) {
    const query = ref('');
    return () => {
      const list = props.items.filter((i) =>
        i.label.toLowerCase().includes(query.value.toLowerCase()),
      );
      return h('div', { class: 'ms-command' }, [
        h('div', { class: 'ms-command__input-row' }, [
          h('input', {
            type: 'search',
            class: 'ms-command__input',
            value: query.value,
            placeholder: '输入命令过滤…',
            onInput: (e: Event) => {
              query.value = (e.target as HTMLInputElement).value;
            },
          }),
        ]),
        h(
          'div',
          { class: 'ms-command__list' },
          list.length > 0
            ? list.map((item) =>
                h(
                  'button',
                  {
                    key: item.id,
                    type: 'button',
                    class: 'ms-command__item',
                    onClick: () => emit('select', item.id),
                  },
                  [
                    h('span', { class: 'ms-command__item-label' }, item.label),
                    item.shortcut
                      ? h('span', { class: 'ms-command__item-shortcut' }, item.shortcut)
                      : null,
                  ],
                ),
              )
            : [h('div', { class: 'ms-command__empty' }, '无匹配命令')],
        ),
      ]);
    };
  },
});

export const Menu = defineComponent({
  name: 'MsMenu',
  props: {
    items: {
      type: Array as PropType<ReadonlyArray<{ id: string; label: string; danger?: boolean }>>,
      default: () => [
        { id: 'edit', label: '编辑节点' },
        { id: 'clone', label: '复制配置' },
        { id: 'delete', label: '删除资源', danger: true },
      ],
    },
  },
  emits: ['select'],
  setup(props, { emit }) {
    return () =>
      h(
        'div',
        { class: 'ms-menu', role: 'menu' },
        props.items.map((it) =>
          h(
            'button',
            {
              key: it.id,
              type: 'button',
              role: 'menuitem',
              class: cx('ms-menu__item', it.danger && 'ms-menu__item--danger'),
              onClick: () => emit('select', it.id),
            },
            [h('span', { class: 'ms-menu__label' }, it.label)],
          ),
        ),
      );
  },
});

export const Dropdown = defineComponent({
  name: 'MsDropdown',
  props: {
    triggerLabel: { type: String, default: '操作菜单 ▾' },
    items: {
      type: Array as PropType<ReadonlyArray<{ id: string; label: string; danger?: boolean }>>,
      default: () => [
        { id: 'export', label: '导出三框架代码' },
        { id: 'mcp', label: '同步到 MCP 目录' },
        { id: 'reset', label: '重置配置', danger: true },
      ],
    },
  },
  emits: ['select'],
  setup(props, { emit }) {
    const open = ref(false);
    return () =>
      h('div', { class: 'ms-dropdown', style: { position: 'relative', display: 'inline-block' } }, [
        h(
          'button',
          {
            type: 'button',
            class: 'ms-button ms-button--outline ms-button--md',
            'aria-expanded': open.value,
            onClick: () => {
              open.value = !open.value;
            },
          },
          props.triggerLabel,
        ),
        open.value
          ? h('div', { class: 'ms-dropdown__panel', style: { marginBlockStart: '0.4rem' } }, [
              h(
                'div',
                { class: 'ms-dropdown__menu', role: 'menu' },
                props.items.map((it) =>
                  h(
                    'button',
                    {
                      key: it.id,
                      type: 'button',
                      class: cx('ms-dropdown__item', it.danger && 'ms-dropdown__item--danger'),
                      onClick: () => {
                        open.value = false;
                        emit('select', it.id);
                      },
                    },
                    [h('span', { class: 'ms-dropdown__label' }, it.label)],
                  ),
                ),
              ),
            ])
          : null,
      ]);
  },
});

export const Menubar = defineComponent({
  name: 'MsMenubar',
  props: {
    menus: {
      type: Array as PropType<ReadonlyArray<{ label: string; items: ReadonlyArray<string> }>>,
      default: () => [
        { label: '文件', items: ['新建工作台', '导出 Schema'] },
        { label: '视图', items: ['亮色模式', '暗色模式'] },
        { label: '协议', items: ['检查 MCP 状态'] },
      ],
    },
  },
  setup(props) {
    const active = ref<string | null>(null);
    return () =>
      h(
        'div',
        { class: 'ms-menubar', role: 'menubar' },
        props.menus.map((m) =>
          h('div', { key: m.label, class: 'ms-menubar__menu ms-menubar__menu--top' }, [
            h(
              'button',
              {
                type: 'button',
                class: cx(
                  'ms-menubar__trigger',
                  active.value === m.label && 'ms-menubar__trigger--open',
                ),
                onClick: () => {
                  active.value = active.value === m.label ? null : m.label;
                },
              },
              m.label,
            ),
            active.value === m.label
              ? h('div', { class: 'ms-menubar__panel' }, [
                  h(
                    'div',
                    { class: 'ms-menubar__list' },
                    m.items.map((it) =>
                      h(
                        'button',
                        {
                          key: it,
                          type: 'button',
                          class: 'ms-menubar__item',
                          onClick: () => {
                            active.value = null;
                          },
                        },
                        [h('span', { class: 'ms-menubar__label' }, it)],
                      ),
                    ),
                  ),
                ])
              : null,
          ]),
        ),
      );
  },
});

export const NavigationMenu = defineComponent({
  name: 'MsNavigationMenu',
  props: {
    items: {
      type: Array as PropType<ReadonlyArray<{ id: string; label: string; desc: string }>>,
      default: () => [
        { id: 'studio', label: '工作台', desc: 'React · Vue 3 · Web Components 同屏对比' },
        { id: 'browser', label: '浏览器能力', desc: '28 项前沿 Web API 组件化封装' },
        { id: 'mcp', label: 'MCP 协议', desc: '零依赖 JSON-RPC 2.0 外部 AI 接入' },
      ],
    },
  },
  setup(props) {
    const openId = ref<string | null>(props.items[0]?.id ?? null);
    return () =>
      h('nav', { class: 'ms-navmenu' }, [
        h(
          'ul',
          { class: 'ms-navmenu__list' },
          props.items.map((item) =>
            h('li', { key: item.id, class: 'ms-navmenu__item' }, [
              h(
                'button',
                {
                  type: 'button',
                  class: 'ms-navmenu__trigger',
                  onClick: () => {
                    openId.value = openId.value === item.id ? null : item.id;
                  },
                },
                item.label,
              ),
            ]),
          ),
        ),
        openId.value
          ? h('div', { class: 'ms-navmenu__content', style: { marginBlockStart: '0.5rem' } }, [
              h(
                'p',
                { style: { margin: 0 } },
                props.items.find((i) => i.id === openId.value)?.desc ?? '',
              ),
            ])
          : null,
      ]);
  },
});

export const AlertDialog = defineComponent({
  name: 'MsAlertDialog',
  props: {
    title: { type: String, default: '确认执行不可逆操作？' },
    message: { type: String, default: '此操作将同步清理缓存分片，确认后立即生效。' },
  },
  emits: ['confirm', 'cancel'],
  setup(props, { emit }) {
    const open = ref(false);
    return () =>
      h('div', null, [
        h(
          'button',
          {
            type: 'button',
            class: 'ms-button ms-button--solid ms-button--md ms-tone-danger',
            onClick: () => {
              open.value = true;
            },
          },
          '打开确认对话框',
        ),
        open.value
          ? h(
              'div',
              {
                class: 'ms-alert-dialog__panel',
                role: 'alertdialog',
                style: { marginBlockStart: '0.6rem' },
              },
              [
                h('div', { class: 'ms-alert-dialog__body' }, [
                  h('h4', { class: 'ms-alert-dialog__title' }, props.title),
                  h('p', { class: 'ms-alert-dialog__message' }, props.message),
                  h('div', { class: 'ms-alert-dialog__actions' }, [
                    h(
                      'button',
                      {
                        type: 'button',
                        class: 'ms-button ms-button--outline ms-button--sm',
                        onClick: () => {
                          open.value = false;
                          emit('cancel');
                        },
                      },
                      '取消',
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        class: 'ms-button ms-button--solid ms-button--sm ms-tone-danger',
                        onClick: () => {
                          open.value = false;
                          emit('confirm');
                        },
                      },
                      '确认执行',
                    ),
                  ]),
                ]),
              ],
            )
          : null,
      ]);
  },
});

export const ContextMenu = defineComponent({
  name: 'MsContextMenu',
  props: {
    items: {
      type: Array as PropType<ReadonlyArray<string>>,
      default: () => ['复制令牌', '查看源码', '检查契约'],
    },
  },
  emits: ['select'],
  setup(props, { emit }) {
    const open = ref(false);
    return () =>
      h('div', { class: 'ms-context-menu-area' }, [
        h(
          'div',
          {
            style: {
              padding: '1.25rem',
              border: '1px dashed var(--ms-color-border)',
              borderRadius: '10px',
              textAlign: 'center',
            },
            onContextmenu: (e: MouseEvent) => {
              e.preventDefault();
              open.value = true;
            },
          },
          '在此区域右键（或点击下方模拟右键）唤起上下文菜单',
        ),
        open.value
          ? h(
              'div',
              { class: 'ms-menu ms-context-menu', style: { marginBlockStart: '0.5rem' } },
              props.items.map((label) =>
                h(
                  'button',
                  {
                    key: label,
                    type: 'button',
                    class: 'ms-menu__item',
                    onClick: () => {
                      open.value = false;
                      emit('select', label);
                    },
                  },
                  label,
                ),
              ),
            )
          : null,
      ]);
  },
});

export const HoverCard = defineComponent({
  name: 'MsHoverCard',
  props: {
    triggerText: { type: String, default: '@magic-scope/mcp' },
    content: {
      type: String,
      default: '独立零依赖 MCP 协议服务端，支持 stdio 与 HTTP JSON-RPC 2.0。',
    },
  },
  setup(props) {
    const open = ref(false);
    return () =>
      h(
        'span',
        {
          class: 'ms-hover-card',
          onMouseenter: () => {
            open.value = true;
          },
          onMouseleave: () => {
            open.value = false;
          },
        },
        [
          h(
            'button',
            {
              type: 'button',
              class: 'ms-button ms-button--ghost ms-button--sm ms-tone-primary',
              onClick: () => {
                open.value = !open.value;
              },
            },
            props.triggerText,
          ),
          open.value
            ? h(
                'div',
                { class: 'ms-hover-card__panel', style: { marginBlockStart: '0.4rem' } },
                props.content,
              )
            : null,
        ],
      );
  },
});

export const Popconfirm = defineComponent({
  name: 'MsPopconfirm',
  props: {
    title: { type: String, default: '确定删除这条记录？' },
    description: { type: String, default: '删除后不可恢复。' },
  },
  emits: ['confirm'],
  setup(props, { emit }) {
    const open = ref(false);
    return () =>
      h('div', { style: { display: 'inline-grid', gap: '0.5rem' } }, [
        h(
          'button',
          {
            type: 'button',
            class: 'ms-button ms-button--outline ms-button--sm ms-tone-danger',
            onClick: () => {
              open.value = !open.value;
            },
          },
          '删除记录',
        ),
        open.value
          ? h(
              'div',
              {
                class: 'ms-popconfirm__body',
                style: {
                  padding: '0.75rem',
                  border: '1px solid var(--ms-color-border)',
                  borderRadius: '10px',
                },
              },
              [
                h('div', { class: 'ms-popconfirm__title' }, [
                  h('span', { class: 'ms-popconfirm__title-text' }, props.title),
                ]),
                h('p', { class: 'ms-popconfirm__desc' }, props.description),
                h('div', { class: 'ms-popconfirm__actions' }, [
                  h(
                    'button',
                    {
                      type: 'button',
                      class: 'ms-button ms-button--outline ms-button--sm ms-popconfirm__cancel',
                      onClick: () => {
                        open.value = false;
                      },
                    },
                    '取消',
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      class: 'ms-button ms-button--solid ms-button--sm ms-tone-danger',
                      onClick: () => {
                        open.value = false;
                        emit('confirm');
                      },
                    },
                    '确定',
                  ),
                ]),
              ],
            )
          : null,
      ]);
  },
});
