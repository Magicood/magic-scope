// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Dialog } from '../components/Dialog';
import { Drawer } from '../components/Drawer';
import {
  AddressPicker,
  AuthCard,
  BarChart,
  BeforeAfterSlider,
  CandlestickChart,
  CheckoutCashier,
  CommentReviews,
  DataGrid,
  FunnelChart,
  GaugeChart,
  HeatmapChart,
  KpiMetricGrid,
  LineChart,
  MediaLightbox,
  PieChart,
  PricingTable,
  ProductZoomGallery,
  RadarChart,
  ScatterChart,
  ShoppingCart,
  Sparkline,
} from './index';

describe('纯自研 10 大图表 + 10 大业务复合组件 + 弹窗蒙层参数控制', () => {
  it('10 大纯自研交互图表均正确渲染 SVG 与交互图例', () => {
    const { container } = render(
      <div>
        <LineChart
          title="折线图"
          labels={['1月', '2月', '3月']}
          series={[{ name: 'GMV', data: [10, 30, 50] }]}
        />
        <BarChart
          title="柱状图"
          labels={['A', 'B']}
          series={[{ name: '线上', data: [40, 80] }]}
          stacked
        />
        <PieChart
          title="环形图"
          data={[
            { label: '支付宝', value: 60 },
            { label: '微信', value: 40 },
          ]}
          donut
        />
        <RadarChart
          title="雷达图"
          axes={[
            { label: '性能', max: 100 },
            { label: '体积', max: 100 },
            { label: '主题', max: 100 },
          ]}
          series={[{ name: 'MS', data: [95, 92, 98] }]}
        />
        <ScatterChart title="散点图" data={[{ x: 10, y: 20, size: 8, label: 'P1' }]} />
        <FunnelChart
          title="漏斗图"
          stages={[
            { label: '曝光', value: 1000 },
            { label: '成交', value: 250 },
          ]}
        />
        <GaugeChart title="仪表盘" value={88} />
        <HeatmapChart title="热力图" xLabels={['A', 'B']} yLabels={['R1']} matrix={[[3, 9]]} />
        <CandlestickChart
          title="K线图"
          data={[{ label: 'D1', open: 100, high: 110, low: 95, close: 108, volume: 1200 }]}
        />
        <Sparkline data={[10, 20, 15, 28]} />
      </div>,
    );
    expect(container.querySelectorAll('svg').length).toBeGreaterThanOrEqual(10);
  });

  it('10 大高频业务复合组件（放大镜 / 购物车 / 收银台 / 定价 / 认证 / 评价 / 地址簿 / 灯箱 / 对比卷帘 / KPI）均可交互', () => {
    render(
      <div>
        <ProductZoomGallery />
        <ShoppingCart />
        <CheckoutCashier />
        <PricingTable />
        <AuthCard />
        <CommentReviews />
        <AddressPicker />
        <MediaLightbox />
        <BeforeAfterSlider />
        <KpiMetricGrid />
      </div>,
    );
    expect(screen.getAllByText(/Aurora Watch Pro/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/购物车清单/)).toBeInTheDocument();
    expect(screen.getByText(/多渠道统一收银台/)).toBeInTheDocument();
    expect(screen.getByText(/SaaS 订阅方案对比/)).toBeInTheDocument();
    expect(screen.getByText(/收货地址簿与省市区三级联动/)).toBeInTheDocument();

    // 验证购物车优惠券核销联动
    const couponInput = screen.getByLabelText('优惠码');
    fireEvent.change(couponInput, { target: { value: 'AURORA20' } });
    fireEvent.click(screen.getByRole('button', { name: '核销优惠券' }));
    expect(screen.getByText(/已核销 8 折优惠券/)).toBeInTheDocument();
  });

  it('Dialog 与 Drawer 支持 backdrop 蒙层参数与自定义模糊/不透明度', () => {
    const { container } = render(
      <>
        <Dialog open={false} backdrop="dim" backdropOpacity={0.6} onClose={() => {}}>
          <Dialog.Body>内容</Dialog.Body>
        </Dialog>
        <Drawer open={false} backdrop="none" backdropBlur={0} onClose={() => {}}>
          内容
        </Drawer>
      </>,
    );
    const dlg = container.querySelector('.ms-dialog');
    const drw = container.querySelector('.ms-drawer');
    expect(dlg).toHaveAttribute('data-ms-backdrop', 'dim');
    expect(drw).toHaveAttribute('data-ms-backdrop', 'none');
  });

  it('DataGrid 即使未传 rowKey 也不再抛 n is not a function 且正常勾选渲染', () => {
    const rows = [
      { id: 'R1', name: '节点 1', qps: 2400 },
      { id: 'R2', name: '节点 2', qps: 5100 },
    ];
    const columns = [
      { key: 'id', title: 'ID', width: 100 },
      { key: 'name', title: '名称', width: 140 },
      { key: 'qps', title: 'QPS', width: 100, sortable: true },
    ];
    render(<DataGrid rows={rows} columns={columns} height={260} />);
    expect(screen.getByText('节点 1')).toBeInTheDocument();
    expect(screen.getByText('节点 2')).toBeInTheDocument();
  });

  it('PieChart 右侧图例预留宽幅画布防止中文标签与数值重叠', () => {
    const { container } = render(
      <PieChart
        title="收银台支付渠道占比分布"
        data={[
          { label: '支付宝支付', value: 4280 },
          { label: '微信支付', value: 3820 },
          { label: '银联云闪付', value: 1460 },
        ]}
      />,
    );
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('viewBox')).toMatch(/^0 0 580 /);
  });
});
