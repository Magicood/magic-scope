import { useState } from 'react';
import type { FrameworkId } from '../core/types';
import { CodeBlock } from '../ui/CodeBlock';

interface EventGroup {
  title: string;
  handler: string;
  desc: string;
  examples: {
    react: string;
    vue: string;
    wc: string;
  };
  /** [React 事件名, Vue 3 绑定, Web Components / 原生事件名, 说明] */
  events: [string, string, string, string][];
}

// 统一跨框架事件映射参考（React 合成事件 / Vue 3 模板监听 / Web Components 原生 DOM 与 ms-* 自定义事件）。
const GROUPS: EventGroup[] = [
  {
    title: '组件自定义事件 Component Custom Events',
    handler: 'onX / @update:model-value / CustomEvent<detail>',
    desc: '受控值变更、弹窗关闭、标签切换等组件专有事件：React 使用驼峰回调，Vue 3 使用 v-model / @事件，Web Components 派发标准可冒泡 CustomEvent（e.detail 取载荷）。',
    examples: {
      react: `import { Input, Switch, Dialog } from '@magic-scope/react';

<Input value={text} onChange={(e) => setText(e.target.value)} />
<Switch checked={on} onChange={(e) => setOn(e.target.checked)} />
<Dialog open={open} onClose={() => setOpen(false)} title="提示">内容</Dialog>`,
      vue: `<script setup lang="ts">
import { ref } from 'vue';
import { Input, Switch, Dialog } from '@magic-scope/vue';

const text = ref('');
const on = ref(true);
const open = ref(false);
</script>

<template>
  <Input v-model="text" />
  <Switch v-model="on" label="启用" />
  <Dialog v-model:open="open" title="提示">内容</Dialog>
</template>`,
      wc: `<ms-input id="ipt" clearable></ms-input>
<ms-switch id="sw" checked label="启用"></ms-switch>
<ms-dialog id="dlg" title="提示">内容</ms-dialog>

<script type="module">
import { registerAll } from '@magic-scope/wc';
registerAll();

document.querySelector('#ipt')?.addEventListener('ms-input', (e) => {
  console.log('最新值:', e.detail.value);
});
document.querySelector('#sw')?.addEventListener('ms-change', (e) => {
  console.log('开关状态:', e.detail.checked);
});
document.querySelector('#dlg')?.addEventListener('ms-close', () => {
  console.log('弹窗已关闭');
});
</script>`,
    },
    events: [
      [
        'onChange / onValueChange',
        'v-model / @update:model-value',
        'ms-input / ms-change',
        '值变化',
      ],
      [
        'onClose / onOpenChange',
        'v-model:open / @close',
        'ms-close / ms-open-change',
        '浮层显隐变化',
      ],
      ['onSelect', '@select', 'ms-select', '选中项变化'],
      [
        'onTabChange / onPageChange',
        '@update:model-value / @change',
        'ms-change',
        '分页 / 选项卡切换',
      ],
      ['onCopy', '@copy', 'ms-copy', '复制完成通知'],
    ],
  },
  {
    title: '鼠标 Mouse',
    handler: 'MouseEvent',
    desc: '鼠标交互事件，回调入参含 clientX / clientY、button、ctrlKey 等坐标与修饰键信息。',
    examples: {
      react: `<Button onClick={(e) => console.log(e.clientX, e.clientY)}>
  点击触发
</Button>`,
      vue: `<template>
  <Button @click="(e) => console.log(e.clientX, e.clientY)">
    点击触发
  </Button>
</template>`,
      wc: `<ms-button id="btn">点击触发</ms-button>
<script type="module">
document.querySelector('#btn')?.addEventListener('click', (e) => {
  console.log(e.clientX, e.clientY);
});
</script>`,
    },
    events: [
      ['onClick', '@click', 'click', '单击'],
      ['onDoubleClick', '@dblclick', 'dblclick', '双击'],
      ['onMouseDown', '@mousedown', 'mousedown', '按下'],
      ['onMouseUp', '@mouseup', 'mouseup', '抬起'],
      ['onMouseEnter', '@mouseenter', 'mouseenter', '移入（不冒泡）'],
      ['onMouseLeave', '@mouseleave', 'mouseleave', '移出（不冒泡）'],
      ['onMouseMove', '@mousemove', 'mousemove', '移动'],
      ['onMouseOver', '@mouseover', 'mouseover', '移入（冒泡）'],
      ['onMouseOut', '@mouseout', 'mouseout', '移出（冒泡）'],
      ['onContextMenu', '@contextmenu', 'contextmenu', '右键（上下文菜单）'],
    ],
  },
  {
    title: '键盘 Keyboard',
    handler: 'KeyboardEvent',
    desc: '键盘交互事件，含 key、code、altKey / ctrlKey / shiftKey / metaKey；Vue 3 支持 @keydown.enter 等按键修饰符。',
    examples: {
      react: `<Input onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} />`,
      vue: `<template>
  <Input @keydown.enter="submit" />
</template>`,
      wc: `<ms-input id="kw"></ms-input>
<script type="module">
document.querySelector('#kw')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') submit();
});
</script>`,
    },
    events: [
      ['onKeyDown', '@keydown', 'keydown', '按下'],
      ['onKeyUp', '@keyup', 'keyup', '抬起'],
      ['onKeyPress', '@keypress', 'keypress', '字符键（已废弃，统一使用 keydown）'],
    ],
  },
  {
    title: '焦点 Focus',
    handler: 'FocusEvent',
    desc: '获焦 / 失焦事件，含 relatedTarget（焦点迁移来源/目标元素）。',
    examples: {
      react: `<Input onBlur={(e) => validate(e.target.value)} />`,
      vue: `<template>
  <Input @blur="validate(text)" />
</template>`,
      wc: `<ms-input id="email"></ms-input>
<script type="module">
document.querySelector('#email')?.addEventListener('focusout', (e) => {
  validate(e.target.value);
});
</script>`,
    },
    events: [
      ['onFocus', '@focus / @focusin', 'focus / focusin', '获得焦点'],
      ['onBlur', '@blur / @focusout', 'blur / focusout', '失去焦点'],
    ],
  },
  {
    title: '指针 Pointer',
    handler: 'PointerEvent',
    desc: '统一鼠标 / 触摸 / 触控笔的指针事件，含 pointerType 与 pressure，适合拖拽与画布交互。',
    examples: {
      react: `<Slider onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)} />`,
      vue: `<template>
  <Slider @pointerdown="(e) => e.currentTarget.setPointerCapture(e.pointerId)" />
</template>`,
      wc: `<ms-slider id="vol" value="50"></ms-slider>
<script type="module">
document.querySelector('#vol')?.addEventListener('pointerdown', (e) => {
  e.currentTarget.setPointerCapture(e.pointerId);
});
</script>`,
    },
    events: [
      ['onPointerDown', '@pointerdown', 'pointerdown', '按下'],
      ['onPointerUp', '@pointerup', 'pointerup', '抬起'],
      ['onPointerMove', '@pointermove', 'pointermove', '移动'],
      ['onPointerEnter', '@pointerenter', 'pointerenter', '移入'],
      ['onPointerLeave', '@pointerleave', 'pointerleave', '移出'],
      ['onPointerOver', '@pointerover', 'pointerover', '移入（冒泡）'],
      ['onPointerOut', '@pointerout', 'pointerout', '移出（冒泡）'],
      ['onPointerCancel', '@pointercancel', 'pointercancel', '取消'],
    ],
  },
  {
    title: '触摸 Touch',
    handler: 'TouchEvent',
    desc: '触屏手势事件，含 touches、changedTouches 触点列表。',
    examples: {
      react: `<Card onTouchStart={(e) => track(e.touches[0])}>触屏卡片</Card>`,
      vue: `<template>
  <Card @touchstart.passive="(e) => track(e.touches[0])">触屏卡片</Card>
</template>`,
      wc: `<ms-card id="touch-card">触屏卡片</ms-card>
<script type="module">
document.querySelector('#touch-card')?.addEventListener(
  'touchstart',
  (e) => track(e.touches[0]),
  { passive: true },
);
</script>`,
    },
    events: [
      ['onTouchStart', '@touchstart', 'touchstart', '触摸开始'],
      ['onTouchMove', '@touchmove', 'touchmove', '触摸移动'],
      ['onTouchEnd', '@touchend', 'touchend', '触摸结束'],
      ['onTouchCancel', '@touchcancel', 'touchcancel', '触摸取消'],
    ],
  },
  {
    title: '滚动 Wheel / Scroll',
    handler: 'WheelEvent / Event',
    desc: '滚轮与容器滚动事件，wheel 含 deltaX / deltaY，scroll 读取 currentTarget.scrollTop。',
    examples: {
      react: `<Container onScroll={(e) => setTop(e.currentTarget.scrollTop)} />`,
      vue: `<template>
  <div @scroll.passive="(e) => (top = e.currentTarget.scrollTop)" />
</template>`,
      wc: `<div id="scroll-box">...</div>
<script type="module">
document.querySelector('#scroll-box')?.addEventListener(
  'scroll',
  (e) => console.log(e.currentTarget.scrollTop),
  { passive: true },
);
</script>`,
    },
    events: [
      ['onWheel', '@wheel', 'wheel', '滚轮'],
      ['onScroll', '@scroll', 'scroll', '滚动'],
    ],
  },
  {
    title: '剪贴板 Clipboard',
    handler: 'ClipboardEvent',
    desc: '复制 / 剪切 / 粘贴事件，含 clipboardData 读取粘贴内容。',
    examples: {
      react: `<Input onPaste={(e) => console.log(e.clipboardData.getData('text'))} />`,
      vue: `<template>
  <Input @paste="(e) => console.log(e.clipboardData?.getData('text'))" />
</template>`,
      wc: `<ms-input id="paste-box"></ms-input>
<script type="module">
document.querySelector('#paste-box')?.addEventListener('paste', (e) => {
  console.log(e.clipboardData?.getData('text'));
});
</script>`,
    },
    events: [
      ['onCopy', '@copy', 'copy', '复制'],
      ['onCut', '@cut', 'cut', '剪切'],
      ['onPaste', '@paste', 'paste', '粘贴'],
    ],
  },
  {
    title: '输入法 Composition',
    handler: 'CompositionEvent',
    desc: '中文 / 日文等输入法组合态事件，含 data 字段，用于避免拼音输入中途误触发搜索。',
    examples: {
      react: `<Input onCompositionEnd={(e) => commit(e.data)} />`,
      vue: `<template>
  <Input @compositionend="(e) => commit(e.data)" />
</template>`,
      wc: `<ms-input id="ime-box"></ms-input>
<script type="module">
document.querySelector('#ime-box')?.addEventListener('compositionend', (e) => {
  commit(e.data);
});
</script>`,
    },
    events: [
      ['onCompositionStart', '@compositionstart', 'compositionstart', '组合开始'],
      ['onCompositionUpdate', '@compositionupdate', 'compositionupdate', '组合更新'],
      ['onCompositionEnd', '@compositionend', 'compositionend', '组合结束'],
    ],
  },
  {
    title: '拖拽 Drag',
    handler: 'DragEvent',
    desc: '原生拖放事件，含 dataTransfer 传递拖拽载荷。',
    examples: {
      react: `<Card draggable onDragStart={(e) => e.dataTransfer.setData('id', id)}>可拖拽卡片</Card>`,
      vue: `<template>
  <Card draggable="true" @dragstart="(e) => e.dataTransfer?.setData('id', id)">
    可拖拽卡片
  </Card>
</template>`,
      wc: `<ms-card id="drag-card" draggable="true">可拖拽卡片</ms-card>
<script type="module">
document.querySelector('#drag-card')?.addEventListener('dragstart', (e) => {
  e.dataTransfer?.setData('id', 'card-1');
});
</script>`,
    },
    events: [
      ['onDragStart', '@dragstart', 'dragstart', '开始拖拽'],
      ['onDrag', '@drag', 'drag', '拖拽中'],
      ['onDragEnd', '@dragend', 'dragend', '拖拽结束'],
      ['onDragEnter', '@dragenter', 'dragenter', '进入目标'],
      ['onDragLeave', '@dragleave', 'dragleave', '离开目标'],
      ['onDragOver', '@dragover', 'dragover', '悬于目标'],
      ['onDrop', '@drop', 'drop', '放下'],
    ],
  },
  {
    title: '表单 Form',
    handler: 'Event / InputEvent / SubmitEvent',
    desc: '表单输入、提交与校验事件；React 与 Vue 均支持受控值，Web Components 同步派发原生事件与 ms-input / ms-change。',
    examples: {
      react: `<form onSubmit={(e) => { e.preventDefault(); submit(); }}>
  <Input value={value} onChange={(e) => setValue(e.target.value)} />
</form>`,
      vue: `<template>
  <form @submit.prevent="submit">
    <Input v-model="value" />
  </form>
</template>`,
      wc: `<form id="profile-form">
  <ms-input name="username"></ms-input>
</form>
<script type="module">
document.querySelector('#profile-form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  submit();
});
</script>`,
    },
    events: [
      ['onChange', '@change / v-model', 'change / ms-change', '值变化'],
      ['onInput', '@input', 'input / ms-input', '实时输入'],
      ['onBeforeInput', '@beforeinput', 'beforeinput', '输入前'],
      ['onSubmit', '@submit.prevent', 'submit', '提交'],
      ['onReset', '@reset', 'reset', '重置'],
      ['onInvalid', '@invalid', 'invalid', '校验失败'],
      ['onSelect', '@select', 'select', '文本选区变化'],
    ],
  },
];

export function CommonEvents() {
  const [fw, setFw] = useState<FrameworkId>('react');

  return (
    <article className="sc-view">
      <header className="sc-view__head">
        <div className="sc-view__crumb">
          参考 Reference
          <span className="sc-badge-fw">React · Vue 3 · Web Components</span>
        </div>
        <h1 className="sc-h1">通用事件 Common Events</h1>
        <p className="sc-summary">
          跨框架事件契约速查：所有透传原生元素的组件（Button / Input / Card / Switch 等）在
          React、Vue 3 与 Web Components 中均支持标准 DOM 事件，同时受控交互统一对齐自定义事件协议。
        </p>
        <p className="sc-desc">
          React 使用 <code>{'onClick={(e) => …}'}</code>；Vue 3 使用 <code>@click="…"</code> 与{' '}
          <code>v-model</code>；Web Components 使用原生 <code>addEventListener('click', …)</code>{' '}
          及带 <code>detail</code> 载荷的 <code>ms-*</code> 自定义事件。
        </p>

        <div className="sc-section__tools" style={{ marginBlockStart: '0.85rem' }}>
          <fieldset className="sc-seg2" aria-label="切换全部代码示例框架">
            {(
              [
                ['react', 'React'],
                ['vue', 'Vue 3'],
                ['wc', 'Web Components'],
              ] as const
            ).map(([k, lab]) => (
              <button
                key={k}
                type="button"
                className="sc-seg2__btn"
                data-active={fw === k ? '' : undefined}
                aria-pressed={fw === k}
                onClick={() => setFw(k)}
              >
                {lab}
              </button>
            ))}
          </fieldset>
        </div>
      </header>

      {GROUPS.map((g) => (
        <section key={g.title} className="sc-section">
          <h2 className="sc-h2">
            {g.title} · <code className="sc-code-type">{g.handler}</code>
          </h2>
          <p className="sc-desc" style={{ marginBlockStart: 0 }}>
            {g.desc}
          </p>
          <div className="sc-table-wrap">
            <table className="sc-proptable">
              <thead>
                <tr>
                  <th>React</th>
                  <th>Vue 3</th>
                  <th>Web Components / DOM</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                {g.events.map(([reactEv, vueEv, wcEv, meaning]) => (
                  <tr key={reactEv}>
                    <td>
                      <code className="sc-code-name" style={{ overflowWrap: 'anywhere' }}>
                        {reactEv}
                      </code>
                    </td>
                    <td>
                      <code className="sc-code-type" style={{ overflowWrap: 'anywhere' }}>
                        {vueEv}
                      </code>
                    </td>
                    <td>
                      <code className="sc-code-def" style={{ overflowWrap: 'anywhere' }}>
                        {wcEv}
                      </code>
                    </td>
                    <td style={{ minInlineSize: '6.5rem' }}>{meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginBlockStart: '0.6rem' }}>
            <CodeBlock sources={g.examples} preferredFramework={fw} defaultOpen />
          </div>
        </section>
      ))}
    </article>
  );
}
