import { Button } from '@magic-scope/react';

export const meta = {
  title: '内置点击水波纹与悬停扫光',
  description:
    'Button 原生内置点击坐标水波纹（ripple 默认开启）与悬停斜向极光扫光（shine），受全局动效/光影开关统一调制。',
  order: 6,
};

export default function MotionEffectsDemo() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
      <Button shine>悬停扫光 + 点击水波纹</Button>
      <Button tone="accent" shine>
        强调色极光扫光
      </Button>
      <Button variant="soft" tone="success">
        柔色点击水波纹
      </Button>
      <Button variant="outline" ripple={false}>
        关闭水波纹 ripple=false
      </Button>
    </div>
  );
}
