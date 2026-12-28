/**
 * 高精度地理定位引擎 + 纯数学 Haversine 球面距离计算（零第三方地图依赖）。
 */

export interface GeoCoord {
  readonly latitude: number;
  readonly longitude: number;
  readonly accuracyMeters: number;
  readonly altitudeMeters?: number | null | undefined;
  readonly speedMps?: number | null | undefined;
  readonly headingDeg?: number | null | undefined;
  readonly timestamp: number;
}

export function isGeolocationSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.geolocation?.getCurrentPosition === 'function'
  );
}

/** Haversine 球面公式计算两个经纬度之间的直线距离（单位：米）。 */
export function haversineDistanceMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

/** 启动持续地理定位监听，返回取消函数。 */
export function watchGeoPosition(handlers: {
  onPosition: (coord: GeoCoord) => void;
  onError?: ((message: string) => void) | undefined;
  enableHighAccuracy?: boolean | undefined;
}): () => void {
  if (!isGeolocationSupported()) {
    handlers.onError?.('当前环境未开放 Geolocation API');
    return () => {};
  }
  const watchId = navigator.geolocation.watchPosition(
    (pos) => {
      handlers.onPosition({
        latitude: Number(pos.coords.latitude.toFixed(6)),
        longitude: Number(pos.coords.longitude.toFixed(6)),
        accuracyMeters: Math.round(pos.coords.accuracy),
        altitudeMeters: pos.coords.altitude,
        speedMps: pos.coords.speed,
        headingDeg: pos.coords.heading,
        timestamp: pos.timestamp,
      });
    },
    (err) => {
      handlers.onError?.(err.message || '定位权限被拒绝或超时');
    },
    {
      enableHighAccuracy: handlers.enableHighAccuracy ?? true,
      timeout: 10000,
      maximumAge: 2000,
    },
  );
  return () => navigator.geolocation.clearWatch(watchId);
}
