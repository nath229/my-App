export type ProductCategory = 'Grains' | 'Oils' | 'Dairy' | 'Beverages' | 'Baking' | 'Produce';

export type ShopOrderStatus = 'pending' | 'out_for_delivery' | 'delivered';

export type WarehouseOrderStatus = 'pending' | 'fulfilled';

export type VanStatus = 'available' | 'on_route';

export type EventTier = 'central' | 'regional' | 'shop_app' | 'wholesaler' | 'warehouse';

export interface Product {
  sku: string;
  name: string;
  category: ProductCategory;
  unitLabel: string;
  wholesalePrice: number;
  warehouseCost: number;
  imageUrl: string;
}

export interface CentralPolicy {
  globalReorderThreshold: number;
  standardRestockBatch: number;
  autoSyncCatalog: boolean;
  lastSyncedAt: string;
}

export interface RegionServer {
  id: string;
  name: string;
  code: string;
  hubCity: string;
  warehouseName: string;
  autoRouteOrders: boolean;
  autoReplenishWholesalers: boolean;
  warehouseStock: Record<string, number>;
  lastHeartbeatAt: string;
}

export interface GroceryShop {
  id: string;
  regionId: string;
  name: string;
  ownerName: string;
  neighborhood: string;
  androidDeviceId: string;
  mapPos: { x: number; y: number };
}

export interface Wholesaler {
  id: string;
  regionId: string;
  name: string;
  managerName: string;
  depotZone: string;
  depotStock: Record<string, number>;
  mapPos: { x: number; y: number };
}

export interface SupplyVan {
  id: string;
  plateNumber: string;
  regionId: string;
  wholesalerId: string;
  driverName: string;
  capacityCases: number;
  status: VanStatus;
  activeOrderId: string | null;
  completedDeliveries: number;
  etaMinutes: number | null;
}

export interface OrderItem {
  sku: string;
  quantity: number;
  unitPrice: number;
}

export interface ShopOrder {
  id: string;
  regionId: string;
  shopId: string;
  wholesalerId: string;
  vanId: string | null;
  items: OrderItem[];
  totalAmount: number;
  status: ShopOrderStatus;
  routingMode: 'auto' | 'manual';
  createdAt: string;
  dispatchedAt: string | null;
  deliveredAt: string | null;
  notes?: string;
}

export interface WarehouseOrder {
  id: string;
  regionId: string;
  wholesalerId: string;
  items: OrderItem[];
  totalCost: number;
  status: WarehouseOrderStatus;
  trigger: 'auto_threshold' | 'manual_request';
  createdAt: string;
  fulfilledAt: string | null;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  tier: EventTier;
  regionId: string | null;
  title: string;
  detail: string;
}

export interface SupplyChainState {
  policy: CentralPolicy;
  products: Product[];
  regions: RegionServer[];
  shops: GroceryShop[];
  wholesalers: Wholesaler[];
  vans: SupplyVan[];
  shopOrders: ShopOrder[];
  warehouseOrders: WarehouseOrder[];
  activityLog: ActivityEvent[];
  sequence: number;
}

export interface EngineResult<T = undefined> {
  ok: boolean;
  state: SupplyChainState;
  data?: T;
  error?: string;
}

export interface NetworkMetrics {
  totalRegions: number;
  activeShopOrders: number;
  deliveredOrders: number;
  vansOnRoute: number;
  totalVans: number;
  pendingWarehouseOrders: number;
  warehouseTotalUnits: number;
  wholesalerTotalUnits: number;
  totalOrderRevenue: number;
  lowStockAlerts: number;
}
