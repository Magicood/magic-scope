import { Badge, Button, Card, Statistic, toast } from '@magic-scope/react';
import {
  CalendarScheduler,
  DataGrid,
  DiffViewer,
  FileUploadManager,
  FormDesigner,
  JsonInspector,
  KanbanBoard,
  QueryBuilder,
} from '@magic-scope/react/scenarios';
import { useMemo, useState } from 'react';
import {
  buildMerchantOrders,
  FULFILLMENT_KANBAN,
  INITIAL_VIP_QUERY,
  type MerchantOrderRow,
  ORDER_COLUMNS,
  PROMO_RULE_NEW,
  PROMO_RULE_OLD,
  VIP_QUERY_FIELDS,
  VIP_SAMPLE_ORDERS,
  WEBHOOK_SAMPLE_JSON,
} from '../data/luminaData';

type AdminTab = 'orders' | 'fulfillment' | 'growth' | 'assets';

export function MerchantAdminView() {
  const [tab, setTab] = useState<AdminTab>('orders');
  const initialOrders = useMemo(() => buildMerchantOrders(5000), []);
  const [orders, setOrders] = useState<MerchantOrderRow[]>(initialOrders);

  const totalGmv = useMemo(() => orders.reduce((sum, o) => sum + o.amount, 0), [orders]);

  return (
    <main className="lm-main">
      <header className="lm-section-head">
        <div>
          <Badge tone="primary" variant="soft">
            ✦ 商家工作台（/admin）· 8 大复合场景引擎实战
          </Badge>
          <h1 className="lm-section-title" style={{ marginBlockStart: '0.35rem' }}>
            Lumina 商家运营与履约中台
          </h1>
          <p className="lm-muted">
            同一套设计令牌无缝切换买家店面与 B 端后台：内置 5,000
            笔订单虚拟网格、拖拽履约看板、发售排期日历、会员圈选规则与促销配置 Diff。
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            window.location.hash = '#/';
          }}
        >
          ← 返回买家店面
        </Button>
      </header>

      <div className="lm-grid">
        <Card variant="elevated">
          <div className="lm-card-body">
            <Statistic title="累计全渠道订单" value={orders.length} suffix="笔" />
          </div>
        </Card>
        <Card variant="elevated">
          <div className="lm-card-body">
            <Statistic title="模拟 GMV 总额" value={totalGmv} prefix="¥" />
          </div>
        </Card>
        <Card variant="elevated">
          <div className="lm-card-body">
            <Statistic title="次日达履约率" value={98.4} precision={1} suffix="%" />
          </div>
        </Card>
      </div>

      <div className="lm-admin-tabs" role="tablist" aria-label="商家后台模块">
        {(
          [
            ['orders', '5,000 笔订单虚拟网格'],
            ['fulfillment', '履约看板与发售排期'],
            ['growth', '会员圈选与活动配置 Diff'],
            ['assets', '售后表单与资源分片上传'],
          ] as const
        ).map(([id, label]) => (
          <Button
            key={id}
            variant={tab === id ? 'solid' : 'outline'}
            tone="primary"
            size="sm"
            onClick={() => setTab(id)}
          >
            {label}
          </Button>
        ))}
      </div>

      {tab === 'orders' && (
        <DataGrid
          columns={ORDER_COLUMNS}
          rows={orders}
          rowKey={(r) => r.id}
          height={440}
          onCellEdit={(rowId, colKey, val) => {
            setOrders((prev) => prev.map((r) => (r.id === rowId ? { ...r, [colKey]: val } : r)));
            toast.success(`已保存订单 ${rowId} 的最新备注`);
          }}
        />
      )}

      {tab === 'fulfillment' && (
        <>
          <KanbanBoard initialColumns={FULFILLMENT_KANBAN} />
          <CalendarScheduler />
        </>
      )}

      {tab === 'growth' && (
        <>
          <QueryBuilder
            fields={VIP_QUERY_FIELDS}
            initialGroup={INITIAL_VIP_QUERY}
            sampleRecords={VIP_SAMPLE_ORDERS}
          />
          <DiffViewer
            oldText={PROMO_RULE_OLD}
            newText={PROMO_RULE_NEW}
            filename="config/winter-promo-rules.json"
          />
          <JsonInspector initialValue={WEBHOOK_SAMPLE_JSON} />
        </>
      )}

      {tab === 'assets' && (
        <>
          <FormDesigner />
          <FileUploadManager />
        </>
      )}
    </main>
  );
}
