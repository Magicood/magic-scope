import {
  deleteOpfsFile,
  listOpfsFiles,
  type OpfsFileItem,
  probeHardwareCapabilities,
  readOpfsFile,
  writeOpfsFile,
} from '@magic-scope/browser';
import {
  type CalendarEventItem,
  createFormDesignerStore,
  DEFAULT_DESIGNER_FIELDS,
  exportFormJsonSchema,
  formatMinutesLabel,
  layoutDayEvents,
  planFileChunks,
} from '@magic-scope/core';
import { computed, defineComponent, h, onBeforeUnmount, onMounted, type PropType, ref } from 'vue';

export const HardwareBridge = defineComponent({
  name: 'MsHardwareBridge',
  setup() {
    const caps = probeHardwareCapabilities();
    return () =>
      h('section', { class: 'ms-hw-bridge' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('div', null, [
            h(
              'h3',
              { class: 'ms-browser-title' },
              'Vue 3 硬件外设桥接（Bluetooth / USB / Serial / NFC）',
            ),
            h('p', { class: 'ms-browser-sub' }, '零依赖探测当前浏览器硬件接口开放状态'),
          ]),
        ]),
        h(
          'div',
          { class: 'ms-hw-bridge__grid' },
          caps.map((cap) =>
            h('div', { key: cap.protocol, class: 'ms-hw-bridge__card' }, [
              h('div', { class: 'ms-hw-bridge__name' }, cap.label),
              h('div', { class: 'ms-hw-bridge__api' }, cap.api),
              h('span', { class: 'ms-browser-sub' }, cap.supported ? '原生支持 ✓' : '当前未开放'),
            ]),
          ),
        ),
      ]);
  },
});

export const OpfsDrive = defineComponent({
  name: 'MsOpfsDrive',
  setup() {
    const files = ref<OpfsFileItem[]>([]);
    const name = ref('vue-aurora-note.txt');
    const content = ref('Vue 3 OPFS 私有磁盘写入测试');
    const reload = async () => {
      files.value = await listOpfsFiles();
    };
    onMounted(() => {
      void reload();
    });
    const save = async () => {
      await writeOpfsFile(name.value, content.value);
      await reload();
    };
    const open = async (fileName: string) => {
      name.value = fileName;
      content.value = (await readOpfsFile(fileName)) ?? '';
    };
    const remove = async (fileName: string) => {
      await deleteOpfsFile(fileName);
      await reload();
    };
    return () =>
      h('section', { class: 'ms-opfs' }, [
        h('div', { class: 'ms-browser-head' }, [
          h('h3', { class: 'ms-browser-title' }, 'Vue 3 OPFS 私有沙盒磁盘'),
          h(
            'button',
            { type: 'button', class: 'ms-browser-btn ms-browser-btn--primary', onClick: save },
            '写入磁盘',
          ),
        ]),
        h('div', { class: 'ms-opfs__layout' }, [
          h(
            'div',
            { class: 'ms-opfs__list' },
            files.value.length === 0
              ? [h('p', { class: 'ms-browser-sub' }, '暂无文件，点击「写入磁盘」创建')]
              : files.value.map((f) =>
                  h('div', { key: f.name, class: 'ms-browser-head' }, [
                    h(
                      'button',
                      {
                        type: 'button',
                        class: 'ms-opfs__item',
                        'data-active': name.value === f.name ? '' : undefined,
                        onClick: () => void open(f.name),
                      },
                      `${f.name} (${f.size}B)`,
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        class: 'ms-browser-btn',
                        onClick: () => void remove(f.name),
                      },
                      '×',
                    ),
                  ]),
                ),
          ),
          h('div', { class: 'ms-opfs__editor' }, [
            h('input', {
              type: 'text',
              class: 'ms-browser-input',
              value: name.value,
              onInput: (e: Event) => {
                name.value = (e.target as HTMLInputElement).value;
              },
            }),
            h('textarea', {
              class: 'ms-opfs__textarea',
              value: content.value,
              onInput: (e: Event) => {
                content.value = (e.target as HTMLTextAreaElement).value;
              },
            }),
          ]),
        ]),
      ]);
  },
});

export const CalendarScheduler = defineComponent({
  name: 'MsCalendarScheduler',
  props: {
    initialEvents: {
      type: Array as PropType<ReadonlyArray<CalendarEventItem>>,
      default: () => [
        {
          id: 'v1',
          title: 'Vue 3 架构评审',
          dayIndex: 0,
          startMinute: 540,
          durationMinutes: 90,
          tone: 'primary',
        },
        {
          id: 'v2',
          title: '并发设计走查',
          dayIndex: 0,
          startMinute: 570,
          durationMinutes: 60,
          tone: 'accent',
        },
        {
          id: 'v3',
          title: 'MCP 集成回归',
          dayIndex: 1,
          startMinute: 660,
          durationMinutes: 90,
          tone: 'success',
        },
      ],
    },
  },
  setup(props) {
    const events = ref<CalendarEventItem[]>([...props.initialEvents]);
    const days = ['周一', '周二', '周三', '周四', '周五'];
    const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
    return () =>
      h('section', { class: 'ms-scheduler' }, [
        h('div', { class: 'ms-scheduler__bar' }, [
          h('h3', { class: 'ms-browser-title' }, `Vue 3 日程调度器（${events.value.length} 项）`),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-scheduler__btn ms-scheduler__btn--primary',
              onClick: () => {
                events.value = [
                  ...events.value,
                  {
                    id: `v-${Date.now()}`,
                    title: `新增排程 #${events.value.length + 1}`,
                    dayIndex: events.value.length % 5,
                    startMinute: 600,
                    durationMinutes: 60,
                    tone: 'warning',
                  },
                ];
              },
            },
            '+ 新增排程',
          ),
        ]),
        h('div', { class: 'ms-scheduler__scroll' }, [
          h('div', { class: 'ms-scheduler__grid' }, [
            h('div', { class: 'ms-scheduler__head-cell' }, '时段'),
            ...days.map((d) => h('div', { key: d, class: 'ms-scheduler__head-cell' }, d)),
            h(
              'div',
              { class: 'ms-scheduler__gutter' },
              hours.map((hr) =>
                h(
                  'div',
                  { key: hr, class: 'ms-scheduler__hour-label' },
                  `${String(hr).padStart(2, '0')}:00`,
                ),
              ),
            ),
            ...days.map((d, dayIdx) => {
              const positioned = layoutDayEvents(
                events.value.filter((e) => e.dayIndex === dayIdx),
                8,
                18,
              );
              return h('div', { key: d, class: 'ms-scheduler__day-col' }, [
                ...hours.map((hr) =>
                  h('button', {
                    key: hr,
                    type: 'button',
                    class: 'ms-scheduler__slot-btn',
                    onClick: () => {
                      events.value = [
                        ...events.value,
                        {
                          id: `v-${Date.now()}`,
                          title: `快捷日程 ${hr}:00`,
                          dayIndex: dayIdx,
                          startMinute: hr * 60,
                          durationMinutes: 60,
                          tone: 'primary',
                        },
                      ];
                    },
                  }),
                ),
                ...positioned.map((pos) =>
                  h(
                    'article',
                    {
                      key: pos.event.id,
                      class: 'ms-scheduler__event',
                      'data-tone': pos.event.tone ?? 'primary',
                      style: {
                        insetBlockStart: `${pos.topPct}%`,
                        blockSize: `${pos.heightPct}%`,
                        insetInlineStart: `calc(${(pos.lane * 100) / pos.laneCount}% + 2px)`,
                        inlineSize: `calc(${100 / pos.laneCount}% - 4px)`,
                      },
                    },
                    [
                      h('div', { class: 'ms-scheduler__event-title' }, pos.event.title),
                      h(
                        'div',
                        { class: 'ms-scheduler__event-time' },
                        `${formatMinutesLabel(pos.event.startMinute)}–${formatMinutesLabel(pos.event.startMinute + pos.event.durationMinutes)}`,
                      ),
                    ],
                  ),
                ),
              ]);
            }),
          ]),
        ]),
      ]);
  },
});

export const FormDesigner = defineComponent({
  name: 'MsFormDesigner',
  setup() {
    const store = createFormDesignerStore(DEFAULT_DESIGNER_FIELDS, 'Vue 3 表单设计器');
    const state = ref(store.getState());
    const unsub = store.subscribe(() => {
      state.value = store.getState();
    });
    onBeforeUnmount(unsub);
    const schemaStr = computed(() =>
      JSON.stringify(exportFormJsonSchema(state.value.title, state.value.fields), null, 2),
    );
    return () =>
      h('section', { class: 'ms-form-designer' }, [
        h('div', { class: 'ms-form-designer__head' }, [
          h(
            'h3',
            { class: 'ms-browser-title' },
            `Vue 3 表单设计器（${state.value.fields.length} 字段）`,
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-form-designer__btn ms-form-designer__btn--primary',
              onClick: () => store.addField('text'),
            },
            '+ 添加文本字段',
          ),
        ]),
        h('pre', { class: 'ms-form-designer__schema' }, schemaStr.value),
      ]);
  },
});

export const FileUploadManager = defineComponent({
  name: 'MsFileUploadManager',
  props: {
    chunkSize: { type: Number, default: 256 * 1024 },
  },
  setup(props) {
    const info = ref('就绪：点击生成模拟切片规划');
    return () =>
      h('section', { class: 'ms-uploader' }, [
        h('div', { class: 'ms-uploader__head' }, [
          h('h3', { class: 'ms-browser-title' }, 'Vue 3 分片上传队列适配器'),
          h(
            'button',
            {
              type: 'button',
              class: 'ms-uploader__btn ms-uploader__btn--primary',
              onClick: () => {
                const chunks = planFileChunks(1536 * 1024, props.chunkSize);
                info.value = `已将 1.5MB 文件切分为 ${chunks.length} 片，就绪对接 /api/ms/uploads/*`;
              },
            },
            '演练 1.5MB 分片规划',
          ),
        ]),
        h('p', { class: 'ms-browser-sub' }, info.value),
      ]);
  },
});

export const RealtimeCollabHub = defineComponent({
  name: 'MsRealtimeCollabHub',
  props: {
    apiBase: { type: String, default: '/api/ms' },
    roomId: { type: String, default: 'aurora-studio' },
  },
  setup(props) {
    const status = ref('等待连接 SSE…');
    onMounted(() => {
      if (typeof EventSource === 'undefined') return;
      const es = new EventSource(`${props.apiBase}/events`);
      es.onopen = () => {
        status.value = `● 已连接 ${props.apiBase}/events（房间 ${props.roomId}）`;
      };
      onBeforeUnmount(() => es.close());
    });
    return () =>
      h('section', { class: 'ms-fullstack-hub' }, [
        h('div', { class: 'ms-fullstack-hub__head' }, [
          h('h3', { class: 'ms-browser-title' }, 'Vue 3 实时协同与 SSE 监听端'),
          h('span', { class: 'ms-uploader__status' }, status.value),
        ]),
      ]);
  },
});
