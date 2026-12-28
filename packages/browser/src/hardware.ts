/**
 * 浏览器硬件桥接引擎 —— 封装 Web Bluetooth / WebUSB / Web Serial / Web NFC 探测与安全配对。
 * 全链路 SSR 安全，未开放或被策略禁止时返回清晰降级结果而不抛出未捕获异常。
 */

export type HardwareProtocol = 'bluetooth' | 'usb' | 'serial' | 'nfc';

export interface HardwareCapabilityStatus {
  readonly protocol: HardwareProtocol;
  readonly label: string;
  readonly api: string;
  readonly supported: boolean;
  readonly secureContext: boolean;
}

export interface PairedHardwareDevice {
  readonly id: string;
  readonly protocol: HardwareProtocol;
  readonly name: string;
  readonly detail: string;
  readonly connectedAt: number;
}

export function isWebBluetoothSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'bluetooth' in navigator &&
    typeof (navigator as { bluetooth?: { requestDevice?: unknown } }).bluetooth?.requestDevice ===
      'function'
  );
}

export function isWebUsbSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'usb' in navigator &&
    typeof (navigator as { usb?: { requestDevice?: unknown } }).usb?.requestDevice === 'function'
  );
}

export function isWebSerialSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'serial' in navigator &&
    typeof (navigator as { serial?: { requestPort?: unknown } }).serial?.requestPort === 'function'
  );
}

export function isWebNfcSupported(): boolean {
  return typeof window !== 'undefined' && 'NDEFReader' in window;
}

export function probeHardwareCapabilities(): HardwareCapabilityStatus[] {
  const secure = typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false;
  return [
    {
      protocol: 'bluetooth',
      label: 'Web Bluetooth 低功耗蓝牙',
      api: 'navigator.bluetooth.requestDevice()',
      supported: isWebBluetoothSupported(),
      secureContext: secure,
    },
    {
      protocol: 'usb',
      label: 'WebUSB 通用外设直连',
      api: 'navigator.usb.requestDevice()',
      supported: isWebUsbSupported(),
      secureContext: secure,
    },
    {
      protocol: 'serial',
      label: 'Web Serial 串口调试',
      api: 'navigator.serial.requestPort()',
      supported: isWebSerialSupported(),
      secureContext: secure,
    },
    {
      protocol: 'nfc',
      label: 'Web NFC 近场标签读写',
      api: 'new NDEFReader().scan()',
      supported: isWebNfcSupported(),
      secureContext: secure,
    },
  ];
}

export async function requestBluetoothDevice(): Promise<
  { ok: true; device: PairedHardwareDevice } | { ok: false; reason: string }
> {
  if (!isWebBluetoothSupported()) {
    return {
      ok: false,
      reason: '当前浏览器未开启 Web Bluetooth API（需 Chromium + HTTPS/localhost）',
    };
  }
  try {
    const bt = (
      navigator as unknown as {
        bluetooth: {
          requestDevice: (opts: { acceptAllDevices: boolean }) => Promise<{
            id?: string;
            name?: string;
          }>;
        };
      }
    ).bluetooth;
    const dev = await bt.requestDevice({ acceptAllDevices: true });
    return {
      ok: true,
      device: {
        id: dev.id ?? `bt-${Date.now()}`,
        protocol: 'bluetooth',
        name: dev.name || '未命名蓝牙外设',
        detail: 'BLE GATT 就绪',
        connectedAt: Date.now(),
      },
    };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : '蓝牙配对已取消' };
  }
}

export async function requestUsbDevice(): Promise<
  { ok: true; device: PairedHardwareDevice } | { ok: false; reason: string }
> {
  if (!isWebUsbSupported()) {
    return { ok: false, reason: '当前浏览器未开启 WebUSB API' };
  }
  try {
    const usb = (
      navigator as unknown as {
        usb: {
          requestDevice: (opts: { filters: unknown[] }) => Promise<{
            productName?: string;
            manufacturerName?: string;
            vendorId?: number;
            productId?: number;
          }>;
        };
      }
    ).usb;
    const dev = await usb.requestDevice({ filters: [] });
    return {
      ok: true,
      device: {
        id: `usb-${dev.vendorId ?? 0}-${dev.productId ?? 0}`,
        protocol: 'usb',
        name: dev.productName || 'USB 外设',
        detail: `${dev.manufacturerName || 'Generic'} · VID 0x${(dev.vendorId ?? 0).toString(16)}`,
        connectedAt: Date.now(),
      },
    };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : 'USB 选择已取消' };
  }
}

export async function requestSerialPort(): Promise<
  { ok: true; device: PairedHardwareDevice } | { ok: false; reason: string }
> {
  if (!isWebSerialSupported()) {
    return { ok: false, reason: '当前浏览器未开启 Web Serial API' };
  }
  try {
    const serial = (
      navigator as unknown as {
        serial: {
          requestPort: () => Promise<{
            getInfo?: () => { usbVendorId?: number; usbProductId?: number };
          }>;
        };
      }
    ).serial;
    const port = await serial.requestPort();
    const info = port.getInfo?.() ?? {};
    return {
      ok: true,
      device: {
        id: `serial-${info.usbVendorId ?? 0}-${Date.now()}`,
        protocol: 'serial',
        name: '串口通信设备',
        detail:
          info.usbVendorId != null
            ? `USB-UART VID 0x${info.usbVendorId.toString(16)}`
            : '115200 bps 就绪',
        connectedAt: Date.now(),
      },
    };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : '串口选择已取消' };
  }
}

/** 查询当前页面已获用户授权的 USB / 串口外设清单。 */
export async function listAuthorizedHardware(): Promise<PairedHardwareDevice[]> {
  const result: PairedHardwareDevice[] = [];
  if (isWebUsbSupported()) {
    try {
      const usb = (
        navigator as unknown as {
          usb: {
            getDevices?: () => Promise<
              Array<{ productName?: string; vendorId?: number; productId?: number }>
            >;
          };
        }
      ).usb;
      const list = (await usb.getDevices?.()) ?? [];
      for (const dev of list) {
        result.push({
          id: `usb-${dev.vendorId ?? 0}-${dev.productId ?? 0}`,
          protocol: 'usb',
          name: dev.productName || '已授权 USB 外设',
          detail: `VID 0x${(dev.vendorId ?? 0).toString(16)}`,
          connectedAt: Date.now(),
        });
      }
    } catch {
      // 忽略权限策略限制
    }
  }
  if (isWebSerialSupported()) {
    try {
      const serial = (
        navigator as unknown as {
          serial: {
            getPorts?: () => Promise<Array<{ getInfo?: () => { usbVendorId?: number } }>>;
          };
        }
      ).serial;
      const ports = (await serial.getPorts?.()) ?? [];
      ports.forEach((p, idx) => {
        const info = p.getInfo?.() ?? {};
        result.push({
          id: `serial-auth-${idx}`,
          protocol: 'serial',
          name: `已授权串口 #${idx + 1}`,
          detail: info.usbVendorId ? `VID 0x${info.usbVendorId.toString(16)}` : 'Serial Port',
          connectedAt: Date.now(),
        });
      });
    } catch {
      // 忽略权限策略限制
    }
  }
  return result;
}
