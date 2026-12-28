import type { Store } from '@magic-scope/core';
import { onScopeDispose, type ShallowRef, shallowRef } from 'vue';

/**
 * Vue 3 对 `@magic-scope/core` 订阅式 Store 的标准薄绑定。
 * 使用 `shallowRef` 承接快照，在当前 effect scope 销毁时自动取消订阅，零泄漏。
 */
export function useCoreStore<S>(store: Store<S>): Readonly<ShallowRef<S>> {
  const state = shallowRef<S>(store.getState());
  const unsub = store.subscribe(() => {
    state.value = store.getState();
  });
  onScopeDispose(unsub);
  return state;
}
