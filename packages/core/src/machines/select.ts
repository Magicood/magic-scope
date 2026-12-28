import { createRovingFocus } from '../createRovingFocus';
import { createStore, type Store } from '../store';

export interface SelectOptionConfig {
  readonly value: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly disabled?: boolean | undefined;
}

export interface SelectMachineConfig {
  options: ReadonlyArray<SelectOptionConfig>;
  value?: string | undefined;
  defaultValue?: string | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  idBase: string;
  onChange?: ((value: string) => void) | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
}

export interface SelectState {
  readonly open: boolean;
  readonly value: string | undefined;
  readonly activeIndex: number;
  readonly selectedOption: SelectOptionConfig | undefined;
}

export interface SelectKeyIntent {
  readonly handled: boolean;
  readonly open?: boolean | undefined;
  readonly commitValue?: string | undefined;
  readonly focusTrigger?: boolean | undefined;
}

export interface SelectMachine extends Store<SelectState> {
  setOpen(open: boolean): void;
  toggle(): void;
  select(value: string): void;
  setActiveIndex(index: number): void;
  clear(): void;
  updateConfig(next: Partial<SelectMachineConfig>): void;
  onTriggerKeyDown(key: string): SelectKeyIntent;
  onListKeyDown(key: string): SelectKeyIntent;
  getTriggerProps(): {
    role: 'combobox';
    'aria-expanded': boolean;
    'aria-haspopup': 'listbox';
    'aria-controls': string;
    'aria-activedescendant': string | undefined;
  };
  getListboxProps(): { id: string; role: 'listbox'; tabIndex: -1 };
  getOptionProps(
    option: SelectOptionConfig,
    index: number,
  ): {
    id: string;
    role: 'option';
    'aria-selected': boolean;
    'aria-disabled': 'true' | undefined;
    'data-active': '' | undefined;
  };
}

/** Select 无头 listbox 状态机(纯状态 + 意图,不碰 DOM / Popover)。 */
export function createSelectMachine(initialConfig: SelectMachineConfig): SelectMachine {
  let config = { ...initialConfig };
  let internalOpen = config.defaultOpen ?? false;
  let internalValue = config.defaultValue;
  let activeIndex = -1;

  const isOpen = () => (config.open !== undefined ? config.open : internalOpen);
  const currentValue = () => (config.value !== undefined ? config.value : internalValue);

  const computeState = (): SelectState => {
    const val = currentValue();
    return {
      open: isOpen(),
      value: val,
      activeIndex,
      selectedOption: val !== undefined ? config.options.find((o) => o.value === val) : undefined,
    };
  };

  const store = createStore<SelectState>(computeState());
  const sync = () => store.setState(computeState());

  const roving = () =>
    createRovingFocus(
      config.options.map((o) => ({ disabled: Boolean(o.disabled) })),
      { loop: true },
    );

  const setOpen = (next: boolean): void => {
    if (next === isOpen()) return;
    if (next) {
      const selectedIdx = config.options.findIndex(
        (o) => o.value === currentValue() && !o.disabled,
      );
      activeIndex = selectedIdx >= 0 ? selectedIdx : roving().first();
    }
    if (config.open === undefined) {
      internalOpen = next;
    }
    sync();
    config.onOpenChange?.(next);
  };

  const select = (next: string): void => {
    const opt = config.options.find((o) => o.value === next);
    if (!opt || opt.disabled) return;
    if (config.value === undefined) {
      internalValue = next;
    }
    sync();
    config.onChange?.(next);
    setOpen(false);
  };

  const clear = (): void => {
    if (config.value === undefined) {
      internalValue = undefined;
    }
    sync();
    config.onChange?.('');
  };

  return {
    getState: store.getState,
    subscribe: store.subscribe,
    setOpen,
    toggle: () => setOpen(!isOpen()),
    select,
    setActiveIndex(index) {
      if (index === activeIndex) return;
      activeIndex = index;
      sync();
    },
    clear,
    updateConfig(next) {
      config = { ...config, ...next };
      sync();
    },
    onTriggerKeyDown(key) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
        setOpen(true);
        return { handled: true, open: true };
      }
      return { handled: false };
    },
    onListKeyDown(key) {
      const r = roving();
      if (key === 'ArrowDown') {
        activeIndex = r.next(activeIndex);
        sync();
        return { handled: true };
      }
      if (key === 'ArrowUp') {
        activeIndex = r.prev(activeIndex);
        sync();
        return { handled: true };
      }
      if (key === 'Home') {
        activeIndex = r.first();
        sync();
        return { handled: true };
      }
      if (key === 'End') {
        activeIndex = r.last();
        sync();
        return { handled: true };
      }
      if (key === 'Enter' || key === ' ') {
        const opt = config.options[activeIndex];
        if (opt && !opt.disabled) {
          select(opt.value);
          return { handled: true, open: false, commitValue: opt.value, focusTrigger: true };
        }
        return { handled: true };
      }
      if (key === 'Escape') {
        setOpen(false);
        return { handled: true, open: false, focusTrigger: true };
      }
      return { handled: false };
    },
    getTriggerProps() {
      const open = isOpen();
      const opt = open ? config.options[activeIndex] : undefined;
      return {
        role: 'combobox',
        'aria-expanded': open,
        'aria-haspopup': 'listbox',
        'aria-controls': `${config.idBase}-listbox`,
        'aria-activedescendant': opt ? `${config.idBase}-opt-${activeIndex}` : undefined,
      };
    },
    getListboxProps() {
      return {
        id: `${config.idBase}-listbox`,
        role: 'listbox',
        tabIndex: -1,
      };
    },
    getOptionProps(option, index) {
      const selected = currentValue() === option.value;
      return {
        id: `${config.idBase}-opt-${index}`,
        role: 'option',
        'aria-selected': selected,
        'aria-disabled': option.disabled ? 'true' : undefined,
        'data-active': index === activeIndex ? '' : undefined,
      };
    },
  };
}
