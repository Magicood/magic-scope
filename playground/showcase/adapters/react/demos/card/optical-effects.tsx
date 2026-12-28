import { Badge, Button, Card } from '@magic-scope/react';

export const meta = {
  title: '内置聚光灯、3D 微倾与入场动效',
  description:
    '无需额外包装组件，直接给基础 Card 传 spotlight、tilt 或 reveal 即可获得指针聚光灯、3D 光学微倾与进场过渡。',
  order: 5,
};

export default function OpticalEffectsDemo() {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '0.85rem',
        inlineSize: '100%',
      }}
    >
      <Card variant="elevated" tone="primary" interactive spotlight tilt reveal="up">
        <Badge tone="primary" variant="subtle">
          spotlight + tilt
        </Badge>
        <h4 style={{ margin: '0.5rem 0 0.35rem' }}>3D 光学微倾卡片</h4>
        <p
          style={{ margin: '0 0 0.75rem', fontSize: '0.84rem', color: 'var(--ms-color-fg-muted)' }}
        >
          移动鼠标即可感受透视倾角与跟随聚光灯。
        </p>
        <Button size="sm" shine>
          带扫光操作钮
        </Button>
      </Card>

      <Card variant="elevated" tone="accent" interactive spotlight>
        <Badge tone="accent" variant="subtle">
          spotlight only
        </Badge>
        <h4 style={{ margin: '0.5rem 0 0.35rem' }}>纯聚光灯卡片</h4>
        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ms-color-fg-muted)' }}>
          保留平面稳定性，仅随指针在表面投射柔和极光光斑。
        </p>
      </Card>
    </div>
  );
}
