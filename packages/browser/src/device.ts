/**
 * 设备硬件、网络质量、存储配额与电量实时遥测引擎（Battery / NetworkInfo / StorageManager）。
 */

export interface DeviceTelemetrySnapshot {
  readonly online: boolean;
  readonly cpuCores: number | null;
  readonly memoryGb: number | null;
  readonly network: {
    readonly supported: boolean;
    readonly effectiveType: string;
    readonly downlinkMbps: number | null;
    readonly rttMs: number | null;
    readonly saveData: boolean;
  };
  readonly battery: {
    readonly supported: boolean;
    readonly levelPct: number | null;
    readonly charging: boolean | null;
  };
  readonly storage: {
    readonly supported: boolean;
    readonly usageMb: number | null;
    readonly quotaMb: number | null;
  };
}

interface NetworkInfoLike {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

interface BatteryManagerLike {
  level: number;
  charging: boolean;
}

export function isNetworkInfoSupported(): boolean {
  return typeof navigator !== 'undefined' && 'connection' in navigator;
}

export function isBatterySupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof (navigator as unknown as { getBattery?: unknown }).getBattery === 'function'
  );
}

export function isStorageEstimateSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.storage?.estimate === 'function';
}

/** 采集一次完整的浏览器设备、网络、电量与持久化存储遥测快照。 */
export async function readDeviceTelemetry(): Promise<DeviceTelemetrySnapshot> {
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const conn = (nav as unknown as { connection?: NetworkInfoLike } | null)?.connection;

  let batteryLevel: number | null = null;
  let batteryCharging: boolean | null = null;
  const batSupported = isBatterySupported();
  if (batSupported && nav) {
    try {
      const bat = await (
        nav as unknown as { getBattery: () => Promise<BatteryManagerLike> }
      ).getBattery();
      batteryLevel = Math.round(bat.level * 100);
      batteryCharging = Boolean(bat.charging);
    } catch {
      // 权限受限时安全降级
    }
  }

  let usageMb: number | null = null;
  let quotaMb: number | null = null;
  const storageSupported = isStorageEstimateSupported();
  if (storageSupported && nav?.storage?.estimate) {
    try {
      const est = await nav.storage.estimate();
      if (typeof est.usage === 'number') usageMb = Math.round((est.usage / 1048576) * 10) / 10;
      if (typeof est.quota === 'number') quotaMb = Math.round(est.quota / 1048576);
    } catch {
      // 安全忽略
    }
  }

  return {
    online: nav ? nav.onLine : true,
    cpuCores: typeof nav?.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : null,
    memoryGb:
      typeof (nav as unknown as { deviceMemory?: number } | null)?.deviceMemory === 'number'
        ? (nav as unknown as { deviceMemory: number }).deviceMemory
        : null,
    network: {
      supported: Boolean(conn),
      effectiveType: conn?.effectiveType ?? 'unknown',
      downlinkMbps: typeof conn?.downlink === 'number' ? conn.downlink : null,
      rttMs: typeof conn?.rtt === 'number' ? conn.rtt : null,
      saveData: Boolean(conn?.saveData),
    },
    battery: {
      supported: batSupported,
      levelPct: batteryLevel,
      charging: batteryCharging,
    },
    storage: {
      supported: storageSupported,
      usageMb,
      quotaMb,
    },
  };
}
