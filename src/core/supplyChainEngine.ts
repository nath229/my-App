import type {
  ActivityEvent,
  CentralPolicy,
  EngineResult,
  EventTier,
  NetworkMetrics,
  OrderItem,
  Product,
  ProductCategory,
  ShopOrder,
  SupplyChainState,
  WarehouseOrder,
} from './types';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Grains',
  'Oils',
  'Dairy',
  'Beverages',
  'Baking',
  'Produce',
];

export const DEFAULT_PRODUCTS: Product[] = [
  {
    sku: 'GRN-101',
    name: 'Long-Grain Basmati Rice',
    category: 'Grains',
    unitLabel: '25 kg sack',
    wholesalePrice: 42,
    warehouseCost: 31,
    imageUrl: '/src/assets/images/grocery_basmati_rice_1796533307329.jpg',
  },
  {
    sku: 'OIL-204',
    name: 'Cold-Pressed Extra Virgin Olive Oil',
    category: 'Oils',
    unitLabel: 'Case of 6 × 1L',
    wholesalePrice: 68,
    warehouseCost: 52,
    imageUrl: '/src/assets/images/grocery_olive_oil_1796533308041.jpg',
  },
  {
    sku: 'DRY-309',
    name: 'Farmhouse Whole Milk Crate',
    category: 'Dairy',
    unitLabel: 'Crate of 12 × 1L',
    wholesalePrice: 24,
    warehouseCost: 17,
    imageUrl: '/src/assets/images/grocery_organic_milk_1796533308510.jpg',
  },
  {
    sku: 'BEV-412',
    name: 'Roasted Arabica Coffee Beans',
    category: 'Beverages',
    unitLabel: 'Case of 10 × 1 kg',
    wholesalePrice: 115,
    warehouseCost: 88,
    imageUrl: '/src/assets/images/grocery_arabica_coffee_1796533309613.jpg',
  },
  {
    sku: 'BKG-515',
    name: 'Stone-Ground Organic Wheat Flour',
    category: 'Baking',
    unitLabel: '25 lb kraft bag',
    wholesalePrice: 28,
    warehouseCost: 20,
    imageUrl: '/src/assets/images/grocery_artisan_flour_1796533310141.jpg',
  },
  {
    sku: 'PRD-620',
    name: 'Heirloom Tomatoes & Greens Crate',
    category: 'Produce',
    unitLabel: '18 kg wooden crate',
    wholesalePrice: 36,
    warehouseCost: 25,
    imageUrl: '/src/assets/images/grocery_fresh_produce_1796533310849.jpg',
  },
];

function cloneState(state: SupplyChainState): SupplyChainState {
  return JSON.parse(JSON.stringify(state)) as SupplyChainState;
}

function appendEvent(
  state: SupplyChainState,
  tier: EventTier,
  regionId: string | null,
  title: string,
  detail: string,
  nowIso: string
): void {
  state.sequence += 1;
  const event: ActivityEvent = {
    id: `EVT-${String(state.sequence).padStart(4, '0')}`,
    timestamp: nowIso,
    tier,
    regionId,
    title,
    detail,
  };
  state.activityLog = [event, ...state.activityLog].slice(0, 60);
}

export function createInitialState(nowIso = new Date('2026-12-05T14:30:00.000Z').toISOString()): SupplyChainState {
  const baseWarehouseNorth: Record<string, number> = {
    'GRN-101': 240,
    'OIL-204': 180,
    'DRY-309': 310,
    'BEV-412': 140,
    'BKG-515': 260,
    'PRD-620': 195,
  };
  const baseWarehouseRiver: Record<string, number> = {
    'GRN-101': 190,
    'OIL-204': 155,
    'DRY-309': 240,
    'BEV-412': 125,
    'BKG-515': 210,
    'PRD-620': 160,
  };
  const baseWarehouseHarbor: Record<string, number> = {
    'GRN-101': 215,
    'OIL-204': 170,
    'DRY-309': 280,
    'BEV-412': 110,
    'BKG-515': 225,
    'PRD-620': 175,
  };

  return {
    policy: {
      globalReorderThreshold: 25,
      standardRestockBatch: 60,
      autoSyncCatalog: true,
      lastSyncedAt: nowIso,
    },
    products: DEFAULT_PRODUCTS.map((p) => ({ ...p })),
    regions: [
      {
        id: 'reg-north',
        name: 'North Metro Region',
        code: 'NM-01',
        hubCity: 'Northfield',
        warehouseName: 'Northfield Central Cold & Dry Warehouse',
        autoRouteOrders: true,
        autoReplenishWholesalers: true,
        warehouseStock: { ...baseWarehouseNorth },
        lastHeartbeatAt: nowIso,
      },
      {
        id: 'reg-river',
        name: 'River Valley Region',
        code: 'RV-02',
        hubCity: 'Alderford',
        warehouseName: 'Alderford Regional Distribution Warehouse',
        autoRouteOrders: true,
        autoReplenishWholesalers: true,
        warehouseStock: { ...baseWarehouseRiver },
        lastHeartbeatAt: nowIso,
      },
      {
        id: 'reg-harbor',
        name: 'Harbor South Region',
        code: 'HS-03',
        hubCity: 'Portside',
        warehouseName: 'Portside Bulk Grocery Warehouse',
        autoRouteOrders: true,
        autoReplenishWholesalers: true,
        warehouseStock: { ...baseWarehouseHarbor },
        lastHeartbeatAt: nowIso,
      },
    ],
    shops: [
      {
        id: 'shop-nm-1',
        regionId: 'reg-north',
        name: 'Greenleaf Corner Market',
        ownerName: 'Priya Nair',
        neighborhood: 'Elmwood District',
        androidDeviceId: 'Pixel 8a · ShopApp 2.4',
        mapPos: { x: 82, y: 20 },
      },
      {
        id: 'shop-nm-2',
        regionId: 'reg-north',
        name: 'Keller Street Grocers',
        ownerName: 'David Morales',
        neighborhood: 'Oakridge East',
        androidDeviceId: 'Galaxy A55 · ShopApp 2.4',
        mapPos: { x: 86, y: 52 },
      },
      {
        id: 'shop-nm-3',
        regionId: 'reg-north',
        name: 'Sunrise Fresh Pantry',
        ownerName: 'Hannah Osei',
        neighborhood: 'Cedar Park',
        androidDeviceId: 'Moto G84 · ShopApp 2.4',
        mapPos: { x: 80, y: 82 },
      },
      {
        id: 'shop-rv-1',
        regionId: 'reg-river',
        name: 'Valley Harvest Mart',
        ownerName: 'Tariq Hassan',
        neighborhood: 'Old Mill Quarter',
        androidDeviceId: 'Pixel 7a · ShopApp 2.4',
        mapPos: { x: 82, y: 28 },
      },
      {
        id: 'shop-rv-2',
        regionId: 'reg-river',
        name: 'Bridgewater Provisions',
        ownerName: 'Mei-Ling Zhou',
        neighborhood: 'South Bend',
        androidDeviceId: 'Galaxy S23 FE · ShopApp 2.4',
        mapPos: { x: 84, y: 74 },
      },
      {
        id: 'shop-hs-1',
        regionId: 'reg-harbor',
        name: 'Dockside Neighborhood Grocer',
        ownerName: 'Carlos Mendez',
        neighborhood: 'Pier 9 Terrace',
        androidDeviceId: 'OnePlus Nord · ShopApp 2.4',
        mapPos: { x: 82, y: 30 },
      },
      {
        id: 'shop-hs-2',
        regionId: 'reg-harbor',
        name: 'Bayside Daily Foods',
        ownerName: 'Amina Diallo',
        neighborhood: 'Seaview Commons',
        androidDeviceId: 'Pixel 8 · ShopApp 2.4',
        mapPos: { x: 84, y: 72 },
      },
    ],
    wholesalers: [
      {
        id: 'whs-nm-1',
        regionId: 'reg-north',
        name: 'Northgate Wholesale Co.',
        managerName: 'Rachel Lindqvist',
        depotZone: 'Sector A Industrial Park',
        depotStock: {
          'GRN-101': 34,
          'OIL-204': 28,
          'DRY-309': 46,
          'BEV-412': 22,
          'BKG-515': 38,
          'PRD-620': 30,
        },
        mapPos: { x: 46, y: 28 },
      },
      {
        id: 'whs-nm-2',
        regionId: 'reg-north',
        name: 'Metroline Food Distributors',
        managerName: 'Sanjay Kapoor',
        depotZone: 'East Loop Logistics Yard',
        depotStock: {
          'GRN-101': 48,
          'OIL-204': 35,
          'DRY-309': 52,
          'BEV-412': 30,
          'BKG-515': 44,
          'PRD-620': 29,
        },
        mapPos: { x: 46, y: 72 },
      },
      {
        id: 'whs-rv-1',
        regionId: 'reg-river',
        name: 'Alder Valley Supply Partners',
        managerName: 'Owen Gallagher',
        depotZone: 'Riverfront Depot 4',
        depotStock: {
          'GRN-101': 42,
          'OIL-204': 30,
          'DRY-309': 40,
          'BEV-412': 26,
          'BKG-515': 35,
          'PRD-620': 32,
        },
        mapPos: { x: 46, y: 48 },
      },
      {
        id: 'whs-hs-1',
        regionId: 'reg-harbor',
        name: 'Southport Wholesale Foods',
        managerName: 'Elena Petrova',
        depotZone: 'Harbor Terminal B',
        depotStock: {
          'GRN-101': 39,
          'OIL-204': 31,
          'DRY-309': 44,
          'BEV-412': 24,
          'BKG-515': 36,
          'PRD-620': 34,
        },
        mapPos: { x: 46, y: 50 },
      },
    ],
    vans: [
      {
        id: 'van-nm-1',
        plateNumber: 'NM-402-SV',
        regionId: 'reg-north',
        wholesalerId: 'whs-nm-1',
        driverName: 'Marcus Vance',
        capacityCases: 80,
        status: 'on_route',
        activeOrderId: 'ORD-1001',
        completedDeliveries: 14,
        etaMinutes: 18,
      },
      {
        id: 'van-nm-2',
        plateNumber: 'NM-408-SV',
        regionId: 'reg-north',
        wholesalerId: 'whs-nm-1',
        driverName: 'Lina Kowalski',
        capacityCases: 75,
        status: 'available',
        activeOrderId: null,
        completedDeliveries: 11,
        etaMinutes: null,
      },
      {
        id: 'van-nm-3',
        plateNumber: 'NM-512-SV',
        regionId: 'reg-north',
        wholesalerId: 'whs-nm-2',
        driverName: 'Derrick Boateng',
        capacityCases: 90,
        status: 'available',
        activeOrderId: null,
        completedDeliveries: 16,
        etaMinutes: null,
      },
      {
        id: 'van-nm-4',
        plateNumber: 'NM-519-SV',
        regionId: 'reg-north',
        wholesalerId: 'whs-nm-2',
        driverName: 'Sofia Ramirez',
        capacityCases: 80,
        status: 'available',
        activeOrderId: null,
        completedDeliveries: 9,
        etaMinutes: null,
      },
      {
        id: 'van-rv-1',
        plateNumber: 'RV-210-SV',
        regionId: 'reg-river',
        wholesalerId: 'whs-rv-1',
        driverName: 'Noah Alvarez',
        capacityCases: 85,
        status: 'available',
        activeOrderId: null,
        completedDeliveries: 12,
        etaMinutes: null,
      },
      {
        id: 'van-rv-2',
        plateNumber: 'RV-214-SV',
        regionId: 'reg-river',
        wholesalerId: 'whs-rv-1',
        driverName: 'Grace Chen',
        capacityCases: 75,
        status: 'available',
        activeOrderId: null,
        completedDeliveries: 8,
        etaMinutes: null,
      },
      {
        id: 'van-hs-1',
        plateNumber: 'HS-305-SV',
        regionId: 'reg-harbor',
        wholesalerId: 'whs-hs-1',
        driverName: 'Victor Okafor',
        capacityCases: 90,
        status: 'available',
        activeOrderId: null,
        completedDeliveries: 13,
        etaMinutes: null,
      },
      {
        id: 'van-hs-2',
        plateNumber: 'HS-311-SV',
        regionId: 'reg-harbor',
        wholesalerId: 'whs-hs-1',
        driverName: 'Clara Bennett',
        capacityCases: 80,
        status: 'available',
        activeOrderId: null,
        completedDeliveries: 10,
        etaMinutes: null,
      },
    ],
    shopOrders: [
      {
        id: 'ORD-1001',
        regionId: 'reg-north',
        shopId: 'shop-nm-1',
        wholesalerId: 'whs-nm-1',
        vanId: 'van-nm-1',
        items: [
          { sku: 'DRY-309', quantity: 10, unitPrice: 24 },
          { sku: 'PRD-620', quantity: 6, unitPrice: 36 },
        ],
        totalAmount: 456,
        status: 'out_for_delivery',
        routingMode: 'auto',
        createdAt: '2026-12-05T13:45:00.000Z',
        dispatchedAt: '2026-12-05T14:05:00.000Z',
        deliveredAt: null,
        notes: 'Morning chilled dairy & produce restock',
      },
      {
        id: 'ORD-1002',
        regionId: 'reg-north',
        shopId: 'shop-nm-2',
        wholesalerId: 'whs-nm-2',
        vanId: null,
        items: [
          { sku: 'GRN-101', quantity: 8, unitPrice: 42 },
          { sku: 'OIL-204', quantity: 5, unitPrice: 68 },
        ],
        totalAmount: 676,
        status: 'pending',
        routingMode: 'auto',
        createdAt: '2026-12-05T14:15:00.000Z',
        dispatchedAt: null,
        deliveredAt: null,
        notes: 'Deliver to back loading alley before 5 PM',
      },
      {
        id: 'ORD-1003',
        regionId: 'reg-river',
        shopId: 'shop-rv-1',
        wholesalerId: 'whs-rv-1',
        vanId: null,
        items: [
          { sku: 'BKG-515', quantity: 12, unitPrice: 28 },
          { sku: 'BEV-412', quantity: 4, unitPrice: 115 },
        ],
        totalAmount: 796,
        status: 'pending',
        routingMode: 'auto',
        createdAt: '2026-12-05T14:20:00.000Z',
        dispatchedAt: null,
        deliveredAt: null,
      },
    ],
    warehouseOrders: [
      {
        id: 'WPO-2001',
        regionId: 'reg-north',
        wholesalerId: 'whs-nm-1',
        items: [{ sku: 'BEV-412', quantity: 60, unitPrice: 88 }],
        totalCost: 5280,
        status: 'pending',
        trigger: 'auto_threshold',
        createdAt: '2026-12-05T14:10:00.000Z',
        fulfilledAt: null,
      },
      {
        id: 'WPO-2002',
        regionId: 'reg-harbor',
        wholesalerId: 'whs-hs-1',
        items: [{ sku: 'BEV-412', quantity: 40, unitPrice: 88 }],
        totalCost: 3520,
        status: 'pending',
        trigger: 'auto_threshold',
        createdAt: '2026-12-05T14:18:00.000Z',
        fulfilledAt: null,
      },
    ],
    activityLog: [
      {
        id: 'EVT-0004',
        timestamp: '2026-12-05T14:20:00.000Z',
        tier: 'shop_app',
        regionId: 'reg-river',
        title: 'Android order ORD-1003 received',
        detail: 'Valley Harvest Mart ordered 16 units; routed to Alder Valley Supply Partners.',
      },
      {
        id: 'EVT-0003',
        timestamp: '2026-12-05T14:15:00.000Z',
        tier: 'regional',
        regionId: 'reg-north',
        title: 'Regional server routed ORD-1002',
        detail: 'Keller Street Grocers order assigned automatically to Metroline Food Distributors.',
      },
      {
        id: 'EVT-0002',
        timestamp: '2026-12-05T14:10:00.000Z',
        tier: 'warehouse',
        regionId: 'reg-north',
        title: 'Auto-replenishment WPO-2001 triggered',
        detail: 'Northgate Wholesale Co. dipped below 25 cases of Arabica Coffee; 60 cases queued at Northfield Warehouse.',
      },
      {
        id: 'EVT-0001',
        timestamp: '2026-12-05T14:05:00.000Z',
        tier: 'wholesaler',
        regionId: 'reg-north',
        title: 'Supply van NM-402-SV dispatched',
        detail: 'Marcus Vance departed Northgate Wholesale Co. with ORD-1001 for Greenleaf Corner Market.',
      },
    ],
    sequence: 4,
  };
}

export interface PlaceShopOrderInput {
  regionId: string;
  shopId: string;
  items: Array<{ sku: string; quantity: number }>;
  notes?: string;
  preferredWholesalerId?: string;
}

export function placeShopOrder(
  currentState: SupplyChainState,
  input: PlaceShopOrderInput,
  nowIso = new Date().toISOString()
): EngineResult<ShopOrder> {
  const state = cloneState(currentState);
  const region = state.regions.find((r) => r.id === input.regionId);
  if (!region) {
    return { ok: false, state: currentState, error: 'Regional server not found.' };
  }

  const shop = state.shops.find((s) => s.id === input.shopId && s.regionId === region.id);
  if (!shop) {
    return { ok: false, state: currentState, error: 'Grocery shop not registered in this region.' };
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, state: currentState, error: 'Add at least one product before placing an order.' };
  }

  const normalizedItems: OrderItem[] = [];
  for (const raw of input.items) {
    const product = state.products.find((p) => p.sku === raw.sku);
    if (!product) {
      return { ok: false, state: currentState, error: `Unknown product SKU: ${raw.sku}.` };
    }
    const qty = Math.floor(Number(raw.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > 500) {
      return {
        ok: false,
        state: currentState,
        error: `Quantity for ${product.name} must be between 1 and 500.`,
      };
    }
    const existing = normalizedItems.find((i) => i.sku === product.sku);
    if (existing) {
      existing.quantity += qty;
    } else {
      normalizedItems.push({
        sku: product.sku,
        quantity: qty,
        unitPrice: product.wholesalePrice,
      });
    }
  }

  const regionalWholesalers = state.wholesalers.filter((w) => w.regionId === region.id);
  if (regionalWholesalers.length === 0) {
    return { ok: false, state: currentState, error: 'No wholesalers registered in this region.' };
  }

  let selectedWholesaler = regionalWholesalers[0];
  let routingMode: 'auto' | 'manual' = 'auto';

  if (input.preferredWholesalerId && !region.autoRouteOrders) {
    const chosen = regionalWholesalers.find((w) => w.id === input.preferredWholesalerId);
    if (chosen) {
      selectedWholesaler = chosen;
      routingMode = 'manual';
    }
  } else {
    // Auto-route to the regional wholesaler that can cover the most line items with lowest active order load
    const scored = regionalWholesalers.map((w) => {
      const canFulfillAll = normalizedItems.every((item) => (w.depotStock[item.sku] ?? 0) >= item.quantity);
      const totalStockMatch = normalizedItems.reduce(
        (acc, item) => acc + Math.min(w.depotStock[item.sku] ?? 0, item.quantity),
        0
      );
      const activeOrders = state.shopOrders.filter(
        (o) => o.wholesalerId === w.id && o.status !== 'delivered'
      ).length;
      return { wholesaler: w, canFulfillAll, totalStockMatch, activeOrders };
    });
    scored.sort((a, b) => {
      if (a.canFulfillAll !== b.canFulfillAll) return a.canFulfillAll ? -1 : 1;
      if (a.totalStockMatch !== b.totalStockMatch) return b.totalStockMatch - a.totalStockMatch;
      return a.activeOrders - b.activeOrders;
    });
    selectedWholesaler = scored[0].wholesaler;
  }

  const nextOrderNumber = 1001 + state.shopOrders.length;
  const totalAmount = normalizedItems.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  const sanitizedNotes = typeof input.notes === 'string' ? input.notes.trim().slice(0, 180) : undefined;

  const newOrder: ShopOrder = {
    id: `ORD-${nextOrderNumber}`,
    regionId: region.id,
    shopId: shop.id,
    wholesalerId: selectedWholesaler.id,
    vanId: null,
    items: normalizedItems,
    totalAmount,
    status: 'pending',
    routingMode,
    createdAt: nowIso,
    dispatchedAt: null,
    deliveredAt: null,
    notes: sanitizedNotes || undefined,
  };

  state.shopOrders = [newOrder, ...state.shopOrders];
  region.lastHeartbeatAt = nowIso;

  const totalUnits = normalizedItems.reduce((sum, i) => sum + i.quantity, 0);
  appendEvent(
    state,
    'shop_app',
    region.id,
    `Android order ${newOrder.id} submitted`,
    `${shop.name} ordered ${totalUnits} cases ($${totalAmount.toLocaleString()}) via Android app.`,
    nowIso
  );
  appendEvent(
    state,
    'regional',
    region.id,
    `Regional server assigned ${newOrder.id}`,
    `${region.code} routed order to ${selectedWholesaler.name} (${routingMode === 'auto' ? 'auto-balanced' : 'manual'}).`,
    nowIso
  );

  return { ok: true, state, data: newOrder };
}

export function dispatchShopOrder(
  currentState: SupplyChainState,
  regionId: string,
  orderId: string,
  vanId: string,
  nowIso = new Date().toISOString()
): EngineResult<{ order: ShopOrder; autoRestockOrder: WarehouseOrder | null }> {
  const state = cloneState(currentState);
  const region = state.regions.find((r) => r.id === regionId);
  if (!region) {
    return { ok: false, state: currentState, error: 'Regional server not found.' };
  }

  const order = state.shopOrders.find((o) => o.id === orderId && o.regionId === regionId);
  if (!order) {
    return { ok: false, state: currentState, error: 'Shop order not found.' };
  }
  if (order.status !== 'pending') {
    return { ok: false, state: currentState, error: `Order ${order.id} is already ${order.status.replace('_', ' ')}.` };
  }

  const wholesaler = state.wholesalers.find((w) => w.id === order.wholesalerId);
  if (!wholesaler) {
    return { ok: false, state: currentState, error: 'Assigned wholesaler not found.' };
  }

  const van = state.vans.find((v) => v.id === vanId && v.wholesalerId === wholesaler.id);
  if (!van) {
    return { ok: false, state: currentState, error: 'Selected supply van does not belong to this wholesaler.' };
  }
  if (van.status !== 'available') {
    return { ok: false, state: currentState, error: `Supply van ${van.plateNumber} is currently on another route.` };
  }

  // Verify wholesaler depot has sufficient stock
  for (const item of order.items) {
    const available = wholesaler.depotStock[item.sku] ?? 0;
    if (available < item.quantity) {
      const product = state.products.find((p) => p.sku === item.sku);
      return {
        ok: false,
        state: currentState,
        error: `Insufficient depot stock for ${product?.name ?? item.sku} (have ${available}, need ${item.quantity}). Request restock from the Regional Warehouse first.`,
      };
    }
  }

  // Deduct stock from wholesaler depot
  for (const item of order.items) {
    wholesaler.depotStock[item.sku] = (wholesaler.depotStock[item.sku] ?? 0) - item.quantity;
  }

  // Update order & supply van status
  order.status = 'out_for_delivery';
  order.vanId = van.id;
  order.dispatchedAt = nowIso;

  const totalCases = order.items.reduce((s, i) => s + i.quantity, 0);
  van.status = 'on_route';
  van.activeOrderId = order.id;
  van.etaMinutes = Math.max(12, Math.min(45, 14 + Math.round(totalCases * 0.7)));

  const shop = state.shops.find((s) => s.id === order.shopId);
  appendEvent(
    state,
    'wholesaler',
    region.id,
    `Van ${van.plateNumber} dispatched for ${order.id}`,
    `${wholesaler.name} loaded ${totalCases} cases with driver ${van.driverName} for ${shop?.name ?? order.shopId} (ETA ${van.etaMinutes} min).`,
    nowIso
  );

  // Check automated replenishment threshold between Wholesaler and Regional Warehouse
  let autoRestockOrder: WarehouseOrder | null = null;
  if (region.autoReplenishWholesalers) {
    const lowStockItems: OrderItem[] = [];
    for (const item of order.items) {
      const remaining = wholesaler.depotStock[item.sku] ?? 0;
      const alreadyPending = state.warehouseOrders.some(
        (wo) =>
          wo.status === 'pending' &&
          wo.wholesalerId === wholesaler.id &&
          wo.items.some((wi) => wi.sku === item.sku)
      );
      if (remaining < state.policy.globalReorderThreshold && !alreadyPending) {
        const product = state.products.find((p) => p.sku === item.sku);
        if (product) {
          lowStockItems.push({
            sku: product.sku,
            quantity: state.policy.standardRestockBatch,
            unitPrice: product.warehouseCost,
          });
        }
      }
    }

    if (lowStockItems.length > 0) {
      const nextWpoNum = 2001 + state.warehouseOrders.length;
      const totalCost = lowStockItems.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
      autoRestockOrder = {
        id: `WPO-${nextWpoNum}`,
        regionId: region.id,
        wholesalerId: wholesaler.id,
        items: lowStockItems,
        totalCost,
        status: 'pending',
        trigger: 'auto_threshold',
        createdAt: nowIso,
        fulfilledAt: null,
      };
      state.warehouseOrders = [autoRestockOrder, ...state.warehouseOrders];
      appendEvent(
        state,
        'regional',
        region.id,
        `Auto-replenishment ${autoRestockOrder.id} created`,
        `${wholesaler.name} fell below threshold (${state.policy.globalReorderThreshold} cases); queued ${lowStockItems.length} SKU(s) at ${region.warehouseName}.`,
        nowIso
      );
    }
  }

  return { ok: true, state, data: { order, autoRestockOrder } };
}

export function deliverShopOrder(
  currentState: SupplyChainState,
  regionId: string,
  orderId: string,
  confirmedBy: 'van_driver' | 'shop_app' = 'van_driver',
  nowIso = new Date().toISOString()
): EngineResult<ShopOrder> {
  const state = cloneState(currentState);
  const order = state.shopOrders.find((o) => o.id === orderId && o.regionId === regionId);
  if (!order) {
    return { ok: false, state: currentState, error: 'Shop order not found.' };
  }
  if (order.status !== 'out_for_delivery') {
    return { ok: false, state: currentState, error: 'Only orders currently out for delivery can be marked delivered.' };
  }

  order.status = 'delivered';
  order.deliveredAt = nowIso;

  if (order.vanId) {
    const van = state.vans.find((v) => v.id === order.vanId);
    if (van) {
      van.status = 'available';
      van.activeOrderId = null;
      van.etaMinutes = null;
      van.completedDeliveries += 1;
    }
  }

  const shop = state.shops.find((s) => s.id === order.shopId);
  appendEvent(
    state,
    confirmedBy === 'shop_app' ? 'shop_app' : 'wholesaler',
    regionId,
    `Order ${order.id} delivered to ${shop?.name ?? order.shopId}`,
    confirmedBy === 'shop_app'
      ? `Confirmed received on ${shop?.ownerName ?? 'shop owner'}'s Android app; supply van released.`
      : `Delivery completed by supply van; van returned to available fleet.`,
    nowIso
  );

  return { ok: true, state, data: order };
}

export function createWarehouseRestockOrder(
  currentState: SupplyChainState,
  regionId: string,
  wholesalerId: string,
  items: Array<{ sku: string; quantity: number }>,
  trigger: 'auto_threshold' | 'manual_request' = 'manual_request',
  nowIso = new Date().toISOString()
): EngineResult<WarehouseOrder> {
  const state = cloneState(currentState);
  const region = state.regions.find((r) => r.id === regionId);
  if (!region) {
    return { ok: false, state: currentState, error: 'Regional server not found.' };
  }
  const wholesaler = state.wholesalers.find((w) => w.id === wholesalerId && w.regionId === regionId);
  if (!wholesaler) {
    return { ok: false, state: currentState, error: 'Wholesaler not found in this region.' };
  }
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, state: currentState, error: 'Specify at least one SKU to restock.' };
  }

  const normalizedItems: OrderItem[] = [];
  for (const raw of items) {
    const product = state.products.find((p) => p.sku === raw.sku);
    if (!product) {
      return { ok: false, state: currentState, error: `Unknown SKU: ${raw.sku}.` };
    }
    const qty = Math.floor(Number(raw.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > 1000) {
      return { ok: false, state: currentState, error: `Restock quantity for ${product.name} must be 1–1000.` };
    }
    normalizedItems.push({ sku: product.sku, quantity: qty, unitPrice: product.warehouseCost });
  }

  const nextWpoNum = 2001 + state.warehouseOrders.length;
  const totalCost = normalizedItems.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  const newOrder: WarehouseOrder = {
    id: `WPO-${nextWpoNum}`,
    regionId,
    wholesalerId,
    items: normalizedItems,
    totalCost,
    status: 'pending',
    trigger,
    createdAt: nowIso,
    fulfilledAt: null,
  };

  state.warehouseOrders = [newOrder, ...state.warehouseOrders];
  const totalCases = normalizedItems.reduce((s, i) => s + i.quantity, 0);
  appendEvent(
    state,
    'wholesaler',
    regionId,
    `Restock request ${newOrder.id} sent to warehouse`,
    `${wholesaler.name} requested ${totalCases} bulk units from ${region.warehouseName}.`,
    nowIso
  );

  return { ok: true, state, data: newOrder };
}

export function fulfillWarehouseOrder(
  currentState: SupplyChainState,
  regionId: string,
  orderId: string,
  nowIso = new Date().toISOString()
): EngineResult<WarehouseOrder> {
  const state = cloneState(currentState);
  const region = state.regions.find((r) => r.id === regionId);
  if (!region) {
    return { ok: false, state: currentState, error: 'Regional warehouse not found.' };
  }

  const order = state.warehouseOrders.find((wo) => wo.id === orderId && wo.regionId === regionId);
  if (!order) {
    return { ok: false, state: currentState, error: 'Warehouse restock order not found.' };
  }
  if (order.status !== 'pending') {
    return { ok: false, state: currentState, error: `Warehouse order ${order.id} is already fulfilled.` };
  }

  const wholesaler = state.wholesalers.find((w) => w.id === order.wholesalerId);
  if (!wholesaler) {
    return { ok: false, state: currentState, error: 'Target wholesaler not found.' };
  }

  for (const item of order.items) {
    const stock = region.warehouseStock[item.sku] ?? 0;
    if (stock < item.quantity) {
      const product = state.products.find((p) => p.sku === item.sku);
      return {
        ok: false,
        state: currentState,
        error: `Regional warehouse short on ${product?.name ?? item.sku} (have ${stock}, need ${item.quantity}). Receive inbound shipment first.`,
      };
    }
  }

  for (const item of order.items) {
    region.warehouseStock[item.sku] = (region.warehouseStock[item.sku] ?? 0) - item.quantity;
    wholesaler.depotStock[item.sku] = (wholesaler.depotStock[item.sku] ?? 0) + item.quantity;
  }

  order.status = 'fulfilled';
  order.fulfilledAt = nowIso;

  const totalUnits = order.items.reduce((sum, i) => sum + i.quantity, 0);
  appendEvent(
    state,
    'warehouse',
    regionId,
    `Warehouse fulfilled ${order.id}`,
    `${region.warehouseName} transferred ${totalUnits} bulk units to ${wholesaler.name}.`,
    nowIso
  );

  return { ok: true, state, data: order };
}

export function receiveWarehouseInbound(
  currentState: SupplyChainState,
  regionId: string,
  sku: string,
  quantity: number,
  nowIso = new Date().toISOString()
): EngineResult<{ sku: string; newLevel: number }> {
  const state = cloneState(currentState);
  const region = state.regions.find((r) => r.id === regionId);
  if (!region) {
    return { ok: false, state: currentState, error: 'Regional warehouse not found.' };
  }
  const product = state.products.find((p) => p.sku === sku);
  if (!product) {
    return { ok: false, state: currentState, error: `Unknown SKU: ${sku}.` };
  }
  const qty = Math.floor(Number(quantity));
  if (!Number.isFinite(qty) || qty < 1 || qty > 5000) {
    return { ok: false, state: currentState, error: 'Inbound shipment quantity must be between 1 and 5,000.' };
  }

  region.warehouseStock[sku] = (region.warehouseStock[sku] ?? 0) + qty;
  appendEvent(
    state,
    'warehouse',
    regionId,
    `Inbound stock received (+${qty} ${sku})`,
    `${region.warehouseName} added ${qty} units of ${product.name}; level now ${region.warehouseStock[sku]}.`,
    nowIso
  );

  return { ok: true, state, data: { sku, newLevel: region.warehouseStock[sku] } };
}

export interface AddCentralProductInput {
  sku: string;
  name: string;
  category: ProductCategory;
  unitLabel: string;
  wholesalePrice: number;
  warehouseCost: number;
  initialWarehouseStock?: number;
}

const CATEGORY_FALLBACK_IMAGE: Record<ProductCategory, string> = {
  Grains: '/src/assets/images/grocery_basmati_rice_1796533307329.jpg',
  Oils: '/src/assets/images/grocery_olive_oil_1796533308041.jpg',
  Dairy: '/src/assets/images/grocery_organic_milk_1796533308510.jpg',
  Beverages: '/src/assets/images/grocery_arabica_coffee_1796533309613.jpg',
  Baking: '/src/assets/images/grocery_artisan_flour_1796533310141.jpg',
  Produce: '/src/assets/images/grocery_fresh_produce_1796533310849.jpg',
};

export function addCentralProduct(
  currentState: SupplyChainState,
  input: AddCentralProductInput,
  nowIso = new Date().toISOString()
): EngineResult<Product> {
  const state = cloneState(currentState);
  const sku = String(input.sku ?? '').trim().toUpperCase();
  const name = String(input.name ?? '').trim();
  const unitLabel = String(input.unitLabel ?? '').trim();

  if (!/^[A-Z0-9-]{3,16}$/.test(sku)) {
    return { ok: false, state: currentState, error: 'SKU must be 3–16 alphanumeric characters or hyphens (e.g. GRN-701).' };
  }
  if (state.products.some((p) => p.sku === sku)) {
    return { ok: false, state: currentState, error: `Product SKU ${sku} already exists in the central catalog.` };
  }
  if (name.length < 2 || name.length > 80) {
    return { ok: false, state: currentState, error: 'Product name must be between 2 and 80 characters.' };
  }
  if (!PRODUCT_CATEGORIES.includes(input.category)) {
    return { ok: false, state: currentState, error: 'Select a valid grocery category.' };
  }
  if (unitLabel.length < 2 || unitLabel.length > 40) {
    return { ok: false, state: currentState, error: 'Unit packaging label is required (e.g. Case of 12).' };
  }

  const wholesalePrice = Number(input.wholesalePrice);
  const warehouseCost = Number(input.warehouseCost);
  if (!Number.isFinite(wholesalePrice) || wholesalePrice <= 0 || wholesalePrice > 10000) {
    return { ok: false, state: currentState, error: 'Wholesale price must be a positive amount.' };
  }
  if (!Number.isFinite(warehouseCost) || warehouseCost <= 0 || warehouseCost > wholesalePrice) {
    return { ok: false, state: currentState, error: 'Warehouse cost must be positive and not exceed wholesale price.' };
  }

  const seedWarehouseQty = Math.max(20, Math.min(2000, Math.floor(Number(input.initialWarehouseStock ?? 160))));
  const seedDepotQty = Math.min(40, Math.floor(seedWarehouseQty * 0.25));

  const newProduct: Product = {
    sku,
    name,
    category: input.category,
    unitLabel,
    wholesalePrice: Math.round(wholesalePrice * 100) / 100,
    warehouseCost: Math.round(warehouseCost * 100) / 100,
    imageUrl: CATEGORY_FALLBACK_IMAGE[input.category],
  };

  state.products = [...state.products, newProduct];
  for (const region of state.regions) {
    region.warehouseStock[sku] = seedWarehouseQty;
    region.lastHeartbeatAt = nowIso;
  }
  for (const wholesaler of state.wholesalers) {
    wholesaler.depotStock[sku] = seedDepotQty;
  }
  state.policy.lastSyncedAt = nowIso;

  appendEvent(
    state,
    'central',
    null,
    `Central server synced ${sku} to all regions`,
    `${name} (${unitLabel}) distributed to ${state.regions.length} regional warehouses (${seedWarehouseQty} units each) and Android shop catalogs.`,
    nowIso
  );

  return { ok: true, state, data: newProduct };
}

export function updateCentralPolicy(
  currentState: SupplyChainState,
  patch: Partial<Pick<CentralPolicy, 'globalReorderThreshold' | 'standardRestockBatch' | 'autoSyncCatalog'>>,
  nowIso = new Date().toISOString()
): EngineResult<CentralPolicy> {
  const state = cloneState(currentState);

  if (patch.globalReorderThreshold !== undefined) {
    const val = Math.floor(Number(patch.globalReorderThreshold));
    if (!Number.isFinite(val) || val < 5 || val > 200) {
      return { ok: false, state: currentState, error: 'Reorder threshold must be between 5 and 200 units.' };
    }
    state.policy.globalReorderThreshold = val;
  }
  if (patch.standardRestockBatch !== undefined) {
    const val = Math.floor(Number(patch.standardRestockBatch));
    if (!Number.isFinite(val) || val < 10 || val > 500) {
      return { ok: false, state: currentState, error: 'Standard restock batch must be between 10 and 500 units.' };
    }
    state.policy.standardRestockBatch = val;
  }
  if (typeof patch.autoSyncCatalog === 'boolean') {
    state.policy.autoSyncCatalog = patch.autoSyncCatalog;
  }

  state.policy.lastSyncedAt = nowIso;
  appendEvent(
    state,
    'central',
    null,
    'Central automation policy updated',
    `Threshold set to ${state.policy.globalReorderThreshold} cases; standard warehouse batch ${state.policy.standardRestockBatch} cases.`,
    nowIso
  );

  return { ok: true, state, data: state.policy };
}

export function updateRegionSettings(
  currentState: SupplyChainState,
  regionId: string,
  patch: { autoRouteOrders?: boolean; autoReplenishWholesalers?: boolean },
  nowIso = new Date().toISOString()
): EngineResult {
  const state = cloneState(currentState);
  const region = state.regions.find((r) => r.id === regionId);
  if (!region) {
    return { ok: false, state: currentState, error: 'Regional server not found.' };
  }

  if (typeof patch.autoRouteOrders === 'boolean') {
    region.autoRouteOrders = patch.autoRouteOrders;
  }
  if (typeof patch.autoReplenishWholesalers === 'boolean') {
    region.autoReplenishWholesalers = patch.autoReplenishWholesalers;
  }
  region.lastHeartbeatAt = nowIso;

  appendEvent(
    state,
    'regional',
    region.id,
    `${region.name} automation settings updated`,
    `Auto-routing: ${region.autoRouteOrders ? 'Enabled' : 'Manual'} · Auto-replenishment: ${region.autoReplenishWholesalers ? 'Enabled' : 'Manual'}.`,
    nowIso
  );

  return { ok: true, state };
}

export function computeNetworkMetrics(state: SupplyChainState, regionId?: string): NetworkMetrics {
  const regions = regionId ? state.regions.filter((r) => r.id === regionId) : state.regions;
  const wholesalers = regionId ? state.wholesalers.filter((w) => w.regionId === regionId) : state.wholesalers;
  const vans = regionId ? state.vans.filter((v) => v.regionId === regionId) : state.vans;
  const shopOrders = regionId ? state.shopOrders.filter((o) => o.regionId === regionId) : state.shopOrders;
  const warehouseOrders = regionId
    ? state.warehouseOrders.filter((wo) => wo.regionId === regionId)
    : state.warehouseOrders;

  const warehouseTotalUnits = regions.reduce(
    (sum, r) => sum + Object.values(r.warehouseStock).reduce((s, n) => s + n, 0),
    0
  );
  const wholesalerTotalUnits = wholesalers.reduce(
    (sum, w) => sum + Object.values(w.depotStock).reduce((s, n) => s + n, 0),
    0
  );

  let lowStockAlerts = 0;
  for (const w of wholesalers) {
    for (const product of state.products) {
      if ((w.depotStock[product.sku] ?? 0) < state.policy.globalReorderThreshold) {
        lowStockAlerts += 1;
      }
    }
  }

  return {
    totalRegions: regions.length,
    activeShopOrders: shopOrders.filter((o) => o.status !== 'delivered').length,
    deliveredOrders: shopOrders.filter((o) => o.status === 'delivered').length,
    vansOnRoute: vans.filter((v) => v.status === 'on_route').length,
    totalVans: vans.length,
    pendingWarehouseOrders: warehouseOrders.filter((wo) => wo.status === 'pending').length,
    warehouseTotalUnits,
    wholesalerTotalUnits,
    totalOrderRevenue: shopOrders.reduce((sum, o) => sum + o.totalAmount, 0),
    lowStockAlerts,
  };
}
