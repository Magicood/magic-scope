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
import type { StudioProduct } from '../data/luminaData';

export interface CartEntry {
  product: StudioProduct;
  qty: number;
}

export interface CheckoutViewProps {
  cart: CartEntry[];
  onClearCart: () => void;
}

export function CheckoutView({ cart, onClearCart }: CheckoutViewProps) {
  const [step, setStep] = useState(0);
  const [recipient, setRecipient] = useState('林知夏');
  const [address, setAddress] = useState('上海市徐汇区极光创意园 A 座 1204');
  const [pin, setPin] = useState('');
  const [orderId, setOrderId] = useState('');

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.qty, 0);
  const shipping = subtotal >= 399 || subtotal === 0 ? 0 : 18;
  const total = subtotal + shipping;

  const completeOrder = () => {
    const id = `ORD-2026${String(Math.floor(1000 + Math.random() * 9000))}`;
    setOrderId(id);
    onClearCart();
    setStep(2);
    toast.success(`订单 ${id} 已完成模拟结算并进入履约队列`);
  };

  return (
    <main className="lm-main">
      <header className="lm-section-head">
        <div>
          <h1 className="lm-section-title">极速结算与履约追踪</h1>
          <p className="lm-muted">
            结合 <code>Steps</code>、<code>PinInput</code>、<code>PasskeyGuard</code>（WebAuthn
            生物认证）与 <code>Timeline</code>{' '}
            演示现代电商无密结算体验（纯前端演示，不产生真实扣款）。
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
          { title: '确认收货与清单', description: '核对商品与运费' },
          { title: '安全校验 / Passkey', description: '指纹或 6 位确认码' },
          { title: '进入履约追踪', description: '实时查看制版与空运节点' },
        ]}
      />

      {step === 0 && (
        <div className="lm-split-2">
          <Card variant="elevated">
            <div className="lm-card-body">
              <h3 className="lm-title-sm">收货人信息</h3>
              <Input
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="收货人姓名"
              />
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="详细收货地址"
              />
              <Alert variant="success" title="包邮权益已生效">
                订单满 ¥399 享顺丰航空次日达免运费；数字资产包付款后即时解锁下载。
              </Alert>
            </div>
          </Card>

          <Card variant="elevated">
            <div className="lm-card-body">
              <h3 className="lm-title-sm">订单摘要（{cart.length} 种商品）</h3>
              {cart.length === 0 ? (
                <p className="lm-muted">
                  购物袋为空，你也可以直接点击下方演示按钮体验后续结算与追踪流程。
                </p>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.product.id}
                    className="lm-row"
                    style={{ justifyContent: 'space-between' }}
                  >
                    <span>
                      {item.product.name} × {item.qty}
                    </span>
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
        <div className="lm-split-2">
          <PasskeyGuard />
          <Card variant="elevated">
            <div className="lm-card-body">
              <Badge tone="primary" variant="soft">
                或输入任意 6 位演示确认码
              </Badge>
              <h3 className="lm-title-sm">安全确认码（PinInput）</h3>
              <p className="lm-muted">输入任意 6 位数字即可完成模拟支付并生成履约追踪时间轴：</p>
              <PinInput length={6} value={pin} onChange={setPin} />
              <div className="lm-row">
                <Button variant="outline" onClick={() => setStep(0)}>
                  上一步
                </Button>
                <Button variant="solid" tone="primary" onClick={completeOrder}>
                  确认完成演示下单
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {step === 2 && (
        <div className="lm-split-2">
          <Result
            status="success"
            title={`演示订单 ${orderId || 'ORD-20268801'} 下单成功`}
            subtitle={`收货人：${recipient} · ${address}`}
            extra={
              <div className="lm-row">
                <Button
                  variant="solid"
                  tone="primary"
                  onClick={() => {
                    window.location.hash = '#/admin';
                  }}
                >
                  去商家后台看履约看板 →
                </Button>
                <Button variant="outline" onClick={() => setStep(0)}>
                  再来一单
                </Button>
              </div>
            }
          />
          <Card variant="elevated">
            <div className="lm-card-body">
              <h3 className="lm-title-sm">实时履约追踪（Timeline）</h3>
              <Timeline>
                <TimelineItem title="支付校验通过（WebAuthn / Pin）" time="刚刚" variant="success">
                  订单已写入履约队列，数字资产授权同步解锁。
                </TimelineItem>
                <TimelineItem
                  title="定制图案热升华 / 激光刻字排产"
                  time="预计 +2h"
                  variant="primary"
                >
                  自动读取你在创意工坊导出的 1:1 WebP 定制稿。
                </TimelineItem>
                <TimelineItem
                  title="声学/外观全检并贴溯源二维码"
                  time="预计明日 09:00"
                  variant="info"
                >
                  收货后可用本站 BarcodeScanner 扫码验真。
                </TimelineItem>
              </Timeline>
            </div>
          </Card>
        </div>
      )}
    </main>
  );
}
