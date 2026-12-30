import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SCENARIO_GUIDES } from './scenarioGuides';
import { SCENARIO_IMPL_REGISTRY, sliceSourceFile } from './scenarioSourceRegistry';

const ROOT = join(import.meta.dirname, '../../..');
const ALL_28_SCENARIOS = [
  'entform',
  'enttable',
  'approval',
  'rbac',
  'importwiz',
  'audit',
  'datagrid',
  'pullrefresh',
  'infinitescroll',
  'swipeaction',
  'masonry',
  'notifications',
  'chat',
  'filterbar',
  'orgchart',
  'kanban',
  'flow',
  'diff',
  'editor',
  'query',
  'gantt',
  'json',
  'workbench',
  'scheduler',
  'cropper',
  'uploader',
  'formdesigner',
  'command',
] as const;

describe('ScenariosLab 28 大复杂场景源码 1:1 对齐与真实仓源直读校验', () => {
  it('28 个场景均具备完整可运行的 React / Vue 3 / Web Components 示例源码（零省略号占位）', () => {
    for (const key of ALL_28_SCENARIOS) {
      const guide = SCENARIO_GUIDES[key];
      expect(guide, `missing guide for ${key}`).toBeDefined();
      for (const fw of ['react', 'vue', 'wc'] as const) {
        const src = guide?.sources[fw] ?? '';
        expect(src.length, `${key}.${fw} demo code too short`).toBeGreaterThan(60);
        expect(src, `${key}.${fw} must not contain [...] placeholder`).not.toContain('[...]');
        expect(src, `${key}.${fw} must not contain {...} placeholder`).not.toContain('{...}');
      }
      expect(guide?.sources.react).toContain('import ');
      expect(guide?.sources.vue).toContain('<template>');
      expect(guide?.sources.wc).toContain('<ms-');
    }
  });

  it('28 个场景均绑定 React / Vue 3 / WC / Core 真实仓库源文件且切片精确命中', () => {
    for (const key of ALL_28_SCENARIOS) {
      const bundle = SCENARIO_IMPL_REGISTRY[key];
      expect(bundle, `missing impl bundle for ${key}`).toBeDefined();
      expect(bundle?.ejectName.length).toBeGreaterThan(2);

      for (const tab of ['react', 'vue', 'wc', 'core'] as const) {
        const entry = bundle?.files[tab];
        expect(entry, `missing ${tab} impl for ${key}`).toBeDefined();
        if (!entry) continue;
        const raw = readFileSync(join(ROOT, entry.path), 'utf8');
        if (entry.startMarker) {
          expect(raw, `${key}.${tab} startMarker not found in ${entry.path}`).toContain(
            entry.startMarker,
          );
        }
        if (entry.endMarker) {
          expect(raw, `${key}.${tab} endMarker not found in ${entry.path}`).toContain(
            entry.endMarker,
          );
        }
        const sliced = sliceSourceFile(raw, entry.startMarker, entry.endMarker);
        expect(sliced.length, `${key}.${tab} sliced source empty`).toBeGreaterThan(120);
        expect(sliced).toContain('export ');
      }
    }
  });
});
