import type { CardVariant } from '@magic-scope/react';
import { Card } from '@magic-scope/react';
import type { ComponentType } from 'react';
import { buildDemos } from '../../core/collectDemos';
import type { ReactAdapter } from '../../core/types';
import type { ControlValues } from '../../types';

function Playground({ values }: { values: ControlValues }) {
  const interactive = values.interactive as boolean;
  const spotlight = values.spotlight as boolean;
  const tilt = values.tilt as boolean;
  return (
    <Card
      variant={values.variant as CardVariant}
      interactive={interactive}
      spotlight={spotlight}
      tilt={tilt}
      style={{ maxInlineSize: '20rem', padding: '1.25rem' }}
    >
      <h3 style={{ marginBlockStart: 0, marginBlockEnd: '0.5rem' }}>项目概览</h3>
      <p style={{ margin: 0, color: 'var(--ms-color-fg-muted)' }}>
        卡片是承载内容的最小容器:标题、描述与操作可自由组合。
        {spotlight || tilt
          ? '移动鼠标即可感受实时聚光灯与 3D 光学微倾。'
          : interactive
            ? '当前可交互,试试悬停或用键盘聚焦。'
            : '开启 interactive / spotlight / tilt 体验交互与光学动效。'}
      </p>
    </Card>
  );
}

const comps = import.meta.glob<{ default: ComponentType }>('./demos/card/*.tsx', { eager: true });
const reactSources = import.meta.glob<string>('./demos/card/*.tsx', {
  eager: true,
  query: '?raw',
  import: 'default',
});

export const adapter: ReactAdapter = {
  id: 'card',
  Playground,
  demos: buildDemos(comps, reactSources),
};
