import { listLocalePacks } from '@magic-scope/core';
import { Button, ConfigProvider, Empty, Pagination } from '@magic-scope/react';
import { useState } from 'react';

const box = {
  display: 'grid',
  gap: 'var(--ms-space-3)',
  padding: 'var(--ms-space-4)',
  borderRadius: 'var(--ms-radius-md)',
  border: '1px solid var(--ms-color-border)',
} as const;

export default function Demo() {
  const [locale, setLocale] = useState('ja-JP');
  const [page, setPage] = useState(2);
  const packs = listLocalePacks();
  const activePack = packs.find((p) => p.locale === locale);

  return (
    <div style={{ display: 'grid', gap: 'var(--ms-space-4)' }}>
      {/* 1. 一键切换 9 大全球内置语言包（含阿拉伯语 ar-SA RTL 自动镜像） */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ms-space-2)' }}>
        {packs.map((pack) => (
          <Button
            key={pack.locale}
            size="sm"
            variant={locale === pack.locale ? 'solid' : 'outline'}
            onClick={() => setLocale(pack.locale)}
          >
            {pack.label} ({pack.locale}
            {pack.dir === 'rtl' ? ' · RTL' : ''})
          </Button>
        ))}
      </div>

      <ConfigProvider locale={locale} style={box}>
        <small style={{ color: 'var(--ms-color-fg-muted)' }}>
          locale=&quot;{locale}&quot; · dir=&quot;{activePack?.dir ?? 'ltr'}&quot; —— Empty 与
          Pagination 均自动消费对应语言包并在阿拉伯语下自动 RTL 镜像
        </small>
        <Empty />
        <Pagination total={12} page={page} onPageChange={setPage} />
      </ConfigProvider>

      {/* 2. 局部覆盖单个 key（基于指定 locale 再增量覆写） */}
      <ConfigProvider
        locale="en-US"
        messages={{ 'empty.description': 'No matching records — custom override' }}
        style={{ ...box, background: 'var(--ms-color-bg-subtle)' }}
      >
        <small style={{ color: 'var(--ms-color-fg-muted)' }}>
          locale=&quot;en-US&quot; + messages 局部覆盖 empty.description
        </small>
        <Empty />
      </ConfigProvider>
    </div>
  );
}
