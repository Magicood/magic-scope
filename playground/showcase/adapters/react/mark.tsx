import type { MarkTone } from '@magic-scope/react';
import { Mark } from '@magic-scope/react';
import type { ComponentType } from 'react';
import { buildDemos } from '../../core/collectDemos';
import type { ReactAdapter } from '../../core/types';
import type { ControlValues } from '../../types';

const SAMPLE =
  '在 Magic-Scope 里,Mark 把命中搜索词的片段包进语义化 mark —— magical 与 magic 不止一处,切换大小写与整词匹配可立刻看到高亮差异。';

function Playground({ values }: { values: ControlValues }) {
  return (
    <p style={{ maxInlineSize: 'min(520px, 100%)', lineHeight: 1.9, margin: 0 }}>
      <Mark
        search={values.search as string}
        tone={values.tone as MarkTone}
        caseSensitive={values.caseSensitive as boolean}
        wholeWord={values.wholeWord as boolean}
      >
        {SAMPLE}
      </Mark>
    </p>
  );
}

const comps = import.meta.glob<{ default: ComponentType }>('./demos/mark/*.tsx', { eager: true });
const reactSources = import.meta.glob<string>('./demos/mark/*.tsx', {
  eager: true,
  query: '?raw',
  import: 'default',
});

export const adapter: ReactAdapter = {
  id: 'mark',
  Playground,
  demos: buildDemos(comps, reactSources),
};
