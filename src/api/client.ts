import type {
  CentralPolicy,
  ProductCategory,
  ShopOrder,
  SupplyChainState,
  WarehouseOrder,
} from '../core/types';

export interface ApiResponse<T = Record<string, unknown>> {
  ok: boolean;
  state?: SupplyChainState;
  error?: string;
  order?: ShopOrder;
  autoRestockOrder?: WarehouseOrder | null;
  warehouseOrder?: WarehouseOrder;
  policy?: CentralPolicy;
  data?: T;
}

async function requestJson<T = Record<string, unknown>>(
  url: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const payload = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !payload.ok) {
    throw new Error(payload.error || `Request failed (${res.status})`);
  }
  return payload;
}

export const supplyChainApi = {
  getState: () => requestJson('/api/system/state'),
  resetDemo: () => requestJson('/api/system/reset', { method: 'POST' }),

  addCentralProduct: (input: {
    sku: string;
    name: string;
    category: ProductCategory;
    unitLabel: string;
    wholesalePrice: number;
    warehouseCost: number;
    initialWarehouseStock: number;
  }) =>
    requestJson('/api/central/products', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  updateCentralPolicy: (patch: {
    globalReorderThreshold?: number;
    standardRestockBatch?: number;
    autoSyncCatalog?: boolean;
  }) =>
    requestJson('/api/central/policy', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  updateRegionSettings: (
    regionId: string,
    patch: { autoRouteOrders?: boolean; autoReplenishWholesalers?: boolean }
  ) =>
    requestJson(`/api/regions/${encodeURIComponent(regionId)}/settings`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  placeShopOrder: (
    regionId: string,
    input: {
      shopId: string;
      items: Array<{ sku: string; quantity: number }>;
      notes?: string;
      preferredWholesalerId?: string;
    }
  ) =>
    requestJson(`/api/regions/${encodeURIComponent(regionId)}/shop-orders`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  dispatchShopOrder: (regionId: string, orderId: string, vanId: string) =>
    requestJson(
      `/api/regions/${encodeURIComponent(regionId)}/shop-orders/${encodeURIComponent(orderId)}/dispatch`,
      {
        method: 'POST',
        body: JSON.stringify({ vanId }),
      }
    ),

  deliverShopOrder: (
    regionId: string,
    orderId: string,
    confirmedBy: 'van_driver' | 'shop_app' = 'van_driver'
  ) =>
    requestJson(
      `/api/regions/${encodeURIComponent(regionId)}/shop-orders/${encodeURIComponent(orderId)}/deliver`,
      {
        method: 'POST',
        body: JSON.stringify({ confirmedBy }),
      }
    ),

  createWarehouseRestockOrder: (
    regionId: string,
    wholesalerId: string,
    items: Array<{ sku: string; quantity: number }>
  ) =>
    requestJson(`/api/regions/${encodeURIComponent(regionId)}/warehouse-orders`, {
      method: 'POST',
      body: JSON.stringify({ wholesalerId, items }),
    }),

  fulfillWarehouseOrder: (regionId: string, orderId: string) =>
    requestJson(
      `/api/regions/${encodeURIComponent(regionId)}/warehouse-orders/${encodeURIComponent(orderId)}/fulfill`,
      {
        method: 'POST',
      }
    ),

  receiveWarehouseInbound: (regionId: string, sku: string, quantity: number) =>
    requestJson(`/api/regions/${encodeURIComponent(regionId)}/warehouse/inbound`, {
      method: 'POST',
      body: JSON.stringify({ sku, quantity }),
    }),
};
