import {
  Alert,
  Badge,
  Button,
  Card,
  Input,
  PinInput,
  Result,
  Steps,
  Timeline,
  TimelineItem,
  toast,
} from '@magic-scope/react';
import { PasskeyGuard } from '@magic-scope/react/browser';
import { useState } from 'react';
import { useLuminaStore } from '../store/luminaStore';

export function CheckoutView() {
  const store = useLuminaStore();
  const [step, setStep] = useState(store.activeOrder ? 2 : 0);
  const [recipient, setRecipient] = useState('林知夏');
  const [city, setCity] = useState('上海');
  const [address, setAddress] = useState('徐汇区极光创意园 A 座 1204');
  const [pin, setPin] = useState('');

  const subtotal = store.cart.reduce((sum, item) => sum + item.product.price * item.qty, 0);
  const shipping = subtotal >= 399 || subtotal === 0 ? 0 : 18;
  const total = subtotal + shipping;

  const completeOrder = () => {
    const created = store.placeRealOrder(recipient, city, address);
    setStep(2);
    toast.success(`订单 ${created.id} 已真实写入商家订单表第 1 行、扣减库存并推送至商家通知中心！`);
  };

  const statusOrder = ['待打包', '定制中', '运输中', '已签收'];
  const currentStatus = store.activeOrder?.status ?? '定制中';
  const statusIdx = Math.max(0, statusOrder.indexOf(currentStatus));

  return (
    <main className="lm-main">
      <header className="lm-section-head">
        <div>
          <h1 className="lm-section-title">极速结算 & 商家跨页实时履约追踪</h1>
          <p className="lm-muted">
            下单后会真实扣减商品库存、在 <code>#/admin</code>{' '}
            订单网格首行新增记录并写入履约看板；商家在后台推进履约后，本页物流时间轴实时同步更新！
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            window.location.hash = '#/';
          }}
        >
          ← 继续逛造物馆
        </Button>
      </header>

      <Steps
        current={step}
        items={[
          { title: '确认收货与定制稿', description: '核对商品与库存' },
          { title: '安全校验 / Passkey', description: '指纹或 6 位确认码' },
          { title: '实时履约追踪', description: '与商家中台双向同步' },
        ]}
      />

      {step === 0 && (
        <div className="lm-balanced-2">
          <Card variant="elevated">
            <div className="lm-card-body lm-card-body--compact">
              <h3 className="lm-title-sm">收货人信息</h3>
              <Input
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="收货人姓名"
              />
              <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="城市" />
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="详细收货地址"
              />
              <Alert variant="success" title="包邮与真实库存联动已就绪">
                提交后将扣减实时库存并立即通知商家中台履约队列。
              </Alert>
            </div>
          </Card>

          <Card variant="elevated">
            <div className="lm-card-body lm-card-body--compact">
              <h3 className="lm-title-sm">订单摘要（{store.cart.length} 种商品）</h3>
              {store.cart.length === 0 ? (
                <p className="lm-muted">
                  购物袋为空，直接点击下方按钮将以默认主推商品「Prism-8
                  桌面微合成器」演示真实下单闭环。
                </p>
              ) : (
                store.cart.map((item) => (
                  <div
                    key={item.product.id}
                    className="lm-row"
                    style={{ justifyContent: 'space-between' }}
                  >
                    <div className="lm-row">
                      {item.customArtUrl ? (
                        <img
                          src={item.customArtUrl}
                          alt="定制预览"
                          style={{
                            inlineSize: '28px',
                            blockSize: '28px',
                            borderRadius: '4px',
                            objectFit: 'cover',
                          }}
                        />
                      ) : null}
                      <span>
                        {item.product.name} × {item.qty}
                      </span>
                      {item.customArtUrl ? (
                        <Badge size="sm" tone="accent">
                          含定制裁剪图
                        </Badge>
                      ) : null}
                    </div>
                    <span className="lm-price">
                      ¥{(item.product.price * item.qty).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
              <div className="lm-row" style={{ justifyContent: 'space-between' }}>
                <span className="lm-muted">应付合计（含运费 ¥{shipping}）</span>
                <span className="lm-price">¥{(total || 1680).toLocaleString()}</span>
              </div>
              <Button variant="solid" tone="primary" fullWidth onClick={() => setStep(1)}>
                前往生物安全确认 →
              </Button>
            </div>
          </Card>
        </div>
      )}

      {step === 1 && (
        <div className="lm-balanced-2">
          <PasskeyGuard />
          <Card variant="elevated">
            <div className="lm-card-body lm-card-body--compact">
              <Badge tone="primary" variant="soft">
                或输入任意 6 位演示确认码
              </Badge>
              <h3 className="lm-title-sm">安全确认码（PinInput）</h3>
              <p className="lm-muted">点击确认下单后，商家后台将立即收到新订单与未读告警：</p>
              <PinInput length={6} value={pin} onChange={setPin} />
              <div className="lm-row">
                <Button variant="outline" onClick={() => setStep(0)}>
                  上一步
                </Button>
                <Button variant="solid" tone="primary" onClick={completeOrder}>
                  确认下单并推送至商家后台
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {step === 2 && (
        <div className="lm-balanced-2">
          <Result
            status="success"
            title={`实时订单 ${store.activeOrder?.id ?? 'ORD-20268801'} 已进入履约`}
            subtitle={`收货人：${store.activeOrder?.customer ?? recipient} · 当前履约态：「${currentStatus}」`}
            extra={
              <div className="lm-row">
                <Button
                  variant="solid"
                  tone="primary"
                  onClick={() => {
                    window.location.hash = '#/admin';
                  }}
                >
                  去商家后台推进此订单履约 →
                </Button>
                <Button variant="outline" onClick={() => setStep(0)}>
                  继续下一单
                </Button>
              </div>
            }
          />
          <Card variant="elevated">
            <div className="lm-card-body lm-card-body--compact">
              <div className="lm-card-meta">
                <h3 className="lm-title-sm">跨页同步履约时间轴（Timeline）</h3>
                <Badge tone={statusIdx >= 3 ? 'success' : 'primary'} variant="solid">
                  {currentStatus}
                </Badge>
              </div>
              <Timeline>
                <TimelineItem title="订单已支付并扣减库存" time="已完成" variant="success">
                  已写入商家 5,000+ 订单 DataGrid 首行与履约看板「定制排产中」。
                </TimelineItem>
                <TimelineItem
                  title="定制排产 / 声学质检"
                  time={statusIdx >= 1 ? '已完成/进行中' : '等待排产'}
                  variant={statusIdx >= 1 ? 'success' : 'primary'}
                >
                  {store.activeOrder?.note ?? '按标准礼盒与防伪码标准出库'}
                </TimelineItem>
                <TimelineItem
                  title="顺丰空运发出"
                  time={statusIdx >= 2 ? '已揽收在途' : '待出库'}
                  variant={statusIdx >= 2 ? 'success' : 'info'}
                >
                  前往商家后台点击「推进履约阶段」即可看到此节点即时变绿！
                </TimelineItem>
                <TimelineItem
                  title="买家签收完结"
                  time={statusIdx >= 3 ? '已签收' : '待签收'}
                  variant={statusIdx >= 3 ? 'success' : 'neutral'}
                >
                  收货后可使用创意工坊 BarcodeScanner 扫码验真。
                </TimelineItem>
              </Timeline>
            </div>
          </Card>
        </div>
      )}
    </main>
  );
}
