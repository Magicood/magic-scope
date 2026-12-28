import { createRovingFocus } from '../createRovingFocus';
import { createStore, type Store } from '../store';

export interface TabsItemConfig {
  readonly value: string;
  readonly disabled?: boolean | undefined;
}

export interface TabsMachineConfig {
  items: ReadonlyArray<TabsItemConfig>;
  value?: string | undefined;
  defaultValue?: string | undefined;
  orientation?: 'horizontal' | 'vertical' | undefined;
  idBase: string;
  onChange?: ((value: string) => void) | undefined;
}

export interface TabsState {
  readonly selected: string | undefined;
  readonly selectedIndex: number;
}

export interface TabsMachine extends Store<TabsState> {
  select(value: string): void;
  updateConfig(next: Partial<TabsMachineConfig>): void;
  onKeyDown(currentIndex: number, key: string): { activateIndex: number; value: string } | null;
  getTabListProps(): { role: 'tablist'; 'aria-orientation': 'horizontal' | 'vertical' };
  getTabProps(
    item: TabsItemConfig,
    index: number,
  ): {
    role: 'tab';
    id: string;
    'aria-selected': boolean;
    'aria-controls': string;
    'aria-disabled': 'true' | undefined;
    tabIndex: 0 | -1;
  };
  getTabPanelProps(value: string): {
    role: 'tabpanel';
    id: string;
    'aria-labelledby': string;
    tabIndex: 0;
    hidden: boolean;
  };
}

/**
 * Tabs 无头状态机(CORE-MIGRATION §4 首个标杆契约):
 * 纯计算选中值、roving 键盘导航与 ARIA 关联 id;焦点落地 / 滑块测量留各框架薄壳。
 */
export function createTabsMachine(initialConfig: TabsMachineConfig): TabsMachine {
  let config = { ...initialConfig };
  const firstEnabled = (items: ReadonlyArray<TabsItemConfig>) =>
    items.find((it) => !it.disabled)?.value;

  let internalValue = config.defaultValue ?? firstEnabled(config.items);

  const computeState = (): TabsState => {
    const selected = config.value !== undefined ? config.value : internalValue;
    const selectedIndex =
      selected !== undefined ? config.items.findIndex((it) => it.value === selected) : -1;
    return { selected, selectedIndex };
  };

  const store = createStore<TabsState>(computeState());
  const sync = () => store.setState(computeState());

  const select = (next: string): void => {
    const item = config.items.find((it) => it.value === next);
    if (!item || item.disabled) return;
    if (next === store.getState().selected) return;
    if (config.value === undefined) {
      internalValue = next;
      sync();
    }
    config.onChange?.(next);
  };

  const onKeyDown = (
    currentIndex: number,
    key: string,
  ): { activateIndex: number; value: string } | null => {
    const vertical = config.orientation === 'vertical';
    const nextKey = vertical ? 'ArrowDown' : 'ArrowRight';
    const prevKey = vertical ? 'ArrowUp' : 'ArrowLeft';
    const roving = createRovingFocus(
      config.items.map((it) => ({ disabled: Boolean(it.disabled) })),
      { loop: true },
    );

    let targetIndex = -1;
    if (key === nextKey) targetIndex = roving.next(currentIndex);
    else if (key === prevKey) targetIndex = roving.prev(currentIndex);
    else if (key === 'Home') targetIndex = roving.first();
    else if (key === 'End') targetIndex = roving.last();
    else return null;

    const target = config.items[targetIndex];
    if (!target || target.disabled) return null;
    select(target.value);
    return { activateIndex: targetIndex, value: target.value };
  };

  return {
    getState: store.getState,
    subscribe: store.subscribe,
    select,
    updateConfig(next) {
      config = { ...config, ...next };
      sync();
    },
    onKeyDown,
    getTabListProps() {
      return {
        role: 'tablist',
        'aria-orientation': config.orientation ?? 'horizontal',
      };
    },
    getTabProps(item, _index) {
      const { selected } = store.getState();
      const isSelected = selected === item.value;
      const disabled = Boolean(item.disabled);
      return {
        role: 'tab',
        id: `${config.idBase}-tab-${item.value}`,
        'aria-selected': isSelected,
        'aria-controls': `${config.idBase}-panel-${item.value}`,
        'aria-disabled': disabled ? 'true' : undefined,
        tabIndex: isSelected && !disabled ? 0 : -1,
      };
    },
    getTabPanelProps(value) {
      const { selected } = store.getState();
      return {
        role: 'tabpanel',
        id: `${config.idBase}-panel-${value}`,
        'aria-labelledby': `${config.idBase}-tab-${value}`,
        tabIndex: 0,
        hidden: selected !== value,
      };
    },
  };
}
