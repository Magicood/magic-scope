import { Alert, Badge, Button, Card, Drawer, Statistic, Switch, toast } from '@magic-scope/react';
import {
  CalendarScheduler,
  DataGrid,
  DiffViewer,
  FileUploadManager,
  FormDesigner,
  JsonInspector,
  KanbanBoard,
  NotificationCenter,
  OrgChart,
  QueryBuilder,
} from '@magic-scope/react/scenarios';
import { useMemo, useState } from 'react';
import {
  type MerchantOrderRow,
  ORDER_COLUMNS,
  PROMO_RULE_NEW,
  PROMO_RULE_OLD,
  VIP_QUERY_FIELDS,
  WEBHOOK_SAMPLE_JSON,
} from '../data/luminaData';
import { LUMINA_ORG_ROOT, useLuminaStore } from '../store/luminaStore';

type AdminTab = 'orders' | 'fulfillment' | 'growth' | 'assets';

export function MerchantAdminView() {
  const store = useLuminaStore();
  const [tab, setTab] = useState<AdminTab>('orders');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedOrgId, setSelectedOrgId] = useState(LUMINA_ORG_ROOT.id);

  const selectedOrder = useMemo(
    () => (selectedOrderId ? (store.orders.find((o) => o.id === selectedOrderId) ?? null) : null),
    [selectedOrderId, store.orders],
  );

  const liveGmv = useMemo(
    () => store.filteredOrders.reduce((sum, o) => sum + o.amount, 0),
    [store.filteredOrders],
  );

  const sampleRecordsForQuery = useMemo(
    () =>
      store.orders.slice(0, 5).map((o) => ({
        name: `${o.id} (${o.channel} / ${o.city} / ¥${o.amount} / ${o.status})`,
        ...o,
      })),
    [store.orders],
  );

  return (
    <main className="lm-main">
      <header className="lm-section-head">
        <div>
          <Badge tone="primary" variant="soft">
            ✦ 商家履约中台（/admin）· 与买家端实时共享状态树
          </Badge>
          <h1 className="lm-section-title" style={{ marginBlockStart: '0.35rem' }}>
            Lumina 商家运营与履约中台
          </h1>
          <p className="lm-muted">
            买家下单即时出现在下方 5,000+ 订单网格第 1 行与通知中心；开启 QueryBuilder
            规则开关可实时筛选全量订单并重算 GMV，推进履约将双向同步买家端物流时间轴。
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

      {store.activeOrder ? (
        <Alert variant="success" title={`买家最新实时订单 ${store.activeOrder.id} 已同步接入`}>
          <div className="lm-row" style={{ justifyContent: 'space-between', marginTop: '0.35rem' }}>
            <span>
              {store.activeOrder.customer} · {store.activeOrder.product} · 实付 ¥
              {store.activeOrder.amount.toLocaleString()} · 当前状态：
              <strong>{store.activeOrder.status}</strong>
            </span>
            <div className="lm-row">
              <Button
                size="sm"
                tone="primary"
                disabled={store.activeOrder.status === '已签收'}
                onClick={() => {
                  const active = store.activeOrder;
                  if (!active) return;
                  const next = store.advanceOrderStatus(active.id);
                  if (next) {
                    toast.success(`订单 ${active.id} 已推进至「${next}」，买家追踪页已同步！`);
                  }
                }}
              >
                {store.activeOrder.status === '已签收' ? '已签收完结 ✓' : '推进下一履约阶段 →'}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  window.location.hash = '#/checkout';
                }}
              >
                切回买家追踪页验证
              </Button>
            </div>
          </div>
        </Alert>
      ) : null}

      <div className="lm-kpi-3">
        <Card variant="elevated" className="lm-eq-card">
          <div className="lm-card-body lm-card-body--compact">
            <Statistic
              title={store.orderQueryEnabled ? '规则命中订单数' : '全渠道累计订单'}
              value={store.filteredOrders.length}
              suffix="笔"
            />
          </div>
        </Card>
        <Card variant="elevated" className="lm-eq-card">
          <div className="lm-card-body lm-card-body--compact">
            <Statistic
              title={store.orderQueryEnabled ? '命中筛选 GMV' : '模拟 GMV 总额'}
              value={liveGmv}
              prefix="¥"
            />
          </div>
        </Card>
        <Card variant="elevated" className="lm-eq-card">
          <div className="lm-card-body lm-card-body--compact">
            <Statistic title="商家未读通知" value={store.unreadNotifCount} suffix="条" />
          </div>
        </Card>
      </div>

      <div className="lm-admin-tabs" role="tablist" aria-label="商家后台模块">
        {(
          [
            ['orders', `订单网格与规则联动 (${store.orders.length.toLocaleString()})`],
            ['fulfillment', '履约看板 · 组织架构 · 排期'],
            ['growth', '通知中心 · 大促 Diff · Webhook'],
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
        <>
          <Card variant="elevated">
            <div className="lm-card-body lm-card-body--compact">
              <div className="lm-section-head">
                <div>
                  <strong style={{ fontSize: '0.94rem' }}>
                    VIP 订单圈选器 ⇄ 5,000+ 订单网格实时联动
                  </strong>
                  <p className="lm-muted">
                    当前条件：<code>{store.orderQuerySql}</code>
                  </p>
                </div>
                <Switch
                  checked={store.orderQueryEnabled}
                  onChange={(e) => store.setOrderQueryEnabled(e.target.checked)}
                >
                  {store.orderQueryEnabled
                    ? `过滤生效中（命中 ${store.filteredOrders.length} 笔）`
                    : '开启规则实时过滤订单表'}
                </Switch>
              </div>
              <QueryBuilder
                fields={VIP_QUERY_FIELDS}
                initialGroup={store.orderQueryGroup}
                sampleRecords={sampleRecordsForQuery}
                onChange={(g, sql) => store.updateOrderQuery(g, sql)}
              />
            </div>
          </Card>

          <DataGrid
            columns={ORDER_COLUMNS}
            rows={store.filteredOrders}
            rowKey={(r) => r.id}
            height={440}
            batchActionLabel="批量推进所选订单履约"
            onBatchAction={(ids) => {
              for (const id of ids) store.advanceOrderStatus(id);
              toast.success(`已批量推进 ${ids.length} 笔订单至下一履约阶段`);
            }}
            onRowClick={(row: MerchantOrderRow) => setSelectedOrderId(row.id)}
            onCellEdit={(rowId, _colKey, val) => {
              store.editOrderNote(rowId, val);
              toast.success(`已保存订单 ${rowId} 的最新备注`);
            }}
          />
        </>
      )}

      {tab === 'fulfillment' && (
        <>
          <KanbanBoard key={`lm-kb-${store.kanbanVersion}`} initialColumns={store.kanbanColumns} />
          <OrgChart
            title="Lumina 设计、品控与极速履约组织树"
            root={LUMINA_ORG_ROOT}
            selectedId={selectedOrgId}
            onSelect={(node) => {
              setSelectedOrgId(node.id);
              toast.info(`已选中履约负责人：${node.name}（${node.department ?? node.title}）`);
            }}
          />
          <CalendarScheduler />
        </>
      )}

      {tab === 'growth' && (
        <>
          <NotificationCenter
            title="商家实时履约与库存通知中心"
            items={store.notifications}
            onMarkRead={store.markNotifRead}
            onMarkAllRead={store.markAllNotifRead}
            onDelete={store.deleteNotif}
            onAction={() => setTab('orders')}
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

      <Drawer
        open={selectedOrder !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedOrderId(null);
        }}
        title={`订单详情与履约操作 · ${selectedOrder?.id ?? ''}`}
        side="end"
        size="md"
      >
        {selectedOrder ? (
          <div style={{ display: 'grid', gap: '0.9rem' }}>
            <div className="lm-card-meta">
              <strong>{selectedOrder.product}</strong>
              <Badge tone="primary" variant="solid">
                {selectedOrder.status}
              </Badge>
            </div>
            <p className="lm-muted">
              买家：{selectedOrder.customer} · 城市：{selectedOrder.city} · 渠道：
              {selectedOrder.channel}
            </p>
            <div className="lm-price">实付金额：¥{selectedOrder.amount.toLocaleString()}</div>
            <p className="lm-muted">备注：{selectedOrder.note}</p>
            <Button
              tone="primary"
              disabled={selectedOrder.status === '已签收'}
              onClick={() => {
                const next = store.advanceOrderStatus(selectedOrder.id);
                if (next) toast.success(`订单 ${selectedOrder.id} 已推进至「${next}」`);
              }}
            >
              {selectedOrder.status === '已签收' ? '该订单已签收完结 ✓' : '推进至下一履约阶段 →'}
            </Button>
          </div>
        ) : null}
      </Drawer>
    </main>
  );
}
