import { createRovingFocus } from '../createRovingFocus';
import { createStore, type Store } from '../store';

export interface AccordionItemConfig {
  readonly value: string;
  readonly disabled?: boolean | undefined;
}

export interface AccordionMachineConfig {
  items: ReadonlyArray<AccordionItemConfig>;
  type?: 'single' | 'multiple' | undefined;
  collapsible?: boolean | undefined;
  value?: ReadonlyArray<string> | undefined;
  defaultValue?: ReadonlyArray<string> | undefined;
  idBase: string;
  onChange?: ((next: string[]) => void) | undefined;
}

export interface AccordionState {
  readonly openValues: ReadonlyArray<string>;
}

export interface AccordionMachine extends Store<AccordionState> {
  isOpen(value: string): boolean;
  toggle(value: string): void;
  updateConfig(next: Partial<AccordionMachineConfig>): void;
  onKeyDown(currentIndex: number, key: string): { focusIndex: number } | null;
  getTriggerProps(
    value: string,
    disabled?: boolean,
  ): {
    id: string;
    'aria-expanded': boolean;
    'aria-controls': string;
    disabled: boolean;
  };
  getPanelProps(value: string): {
    id: string;
    role: 'region';
    'aria-labelledby': string;
    'aria-hidden': boolean;
  };
}

export function createAccordionMachine(initialConfig: AccordionMachineConfig): AccordionMachine {
  let config = { ...initialConfig };
  let internal: string[] = [...(config.defaultValue ?? [])];

  const current = (): ReadonlyArray<string> =>
    config.value !== undefined ? config.value : internal;

  const store = createStore<AccordionState>({ openValues: current() });
  const sync = () => store.setState({ openValues: [...current()] });

  const toggle = (value: string): void => {
    const item = config.items.find((it) => it.value === value);
    if (item?.disabled) return;

    const list = current();
    const isCurrentlyOpen = list.includes(value);
    const type = config.type ?? 'single';
    const collapsible = config.collapsible ?? true;

    let next: string[];
    if (type === 'multiple') {
      next = isCurrentlyOpen ? list.filter((v) => v !== value) : [...list, value];
    } else if (isCurrentlyOpen) {
      if (!collapsible) return;
      next = [];
    } else {
      next = [value];
    }

    if (config.value === undefined) {
      internal = next;
      sync();
    }
    config.onChange?.(next);
  };

  const onKeyDown = (currentIndex: number, key: string): { focusIndex: number } | null => {
    const roving = createRovingFocus(
      config.items.map((it) => ({ disabled: Boolean(it.disabled) })),
      { loop: true },
    );
    let focusIndex = -1;
    if (key === 'ArrowDown') focusIndex = roving.next(currentIndex);
    else if (key === 'ArrowUp') focusIndex = roving.prev(currentIndex);
    else if (key === 'Home') focusIndex = roving.first();
    else if (key === 'End') focusIndex = roving.last();
    else return null;
    return focusIndex >= 0 ? { focusIndex } : null;
  };

  return {
    getState: store.getState,
    subscribe: store.subscribe,
    isOpen: (value) => current().includes(value),
    toggle,
    updateConfig(next) {
      config = { ...config, ...next };
      sync();
    },
    onKeyDown,
    getTriggerProps(value, disabled = false) {
      return {
        id: `${config.idBase}-trigger-${value}`,
        'aria-expanded': current().includes(value),
        'aria-controls': `${config.idBase}-panel-${value}`,
        disabled,
      };
    },
    getPanelProps(value) {
      return {
        id: `${config.idBase}-panel-${value}`,
        role: 'region',
        'aria-labelledby': `${config.idBase}-trigger-${value}`,
        'aria-hidden': !current().includes(value),
      };
    },
  };
}
