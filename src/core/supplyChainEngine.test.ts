import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addCentralProduct,
  computeNetworkMetrics,
  createInitialState,
  createWarehouseRestockOrder,
  deliverShopOrder,
  dispatchShopOrder,
  fulfillWarehouseOrder,
  placeShopOrder,
  receiveWarehouseInbound,
  updateCentralPolicy,
  updateRegionSettings,
} from './supplyChainEngine';

test('placeShopOrder validates items and routes to regional wholesaler', () => {
  const initial = createInitialState();

  const emptyRes = placeShopOrder(initial, {
    regionId: 'reg-north',
    shopId: 'shop-nm-1',
    items: [],
  });
  assert.equal(emptyRes.ok, false);

  const okRes = placeShopOrder(initial, {
    regionId: 'reg-north',
    shopId: 'shop-nm-1',
    items: [
      { sku: 'GRN-101', quantity: 5 },
      { sku: 'OIL-204', quantity: 2 },
    ],
    notes: 'Deliver before noon',
  });

  assert.equal(okRes.ok, true);
  assert.ok(okRes.data);
  assert.equal(okRes.data.totalAmount, 5 * 42 + 2 * 68);
  assert.equal(okRes.data.status, 'pending');
  assert.equal(okRes.state.shopOrders.length, initial.shopOrders.length + 1);
});

test('dispatchShopOrder deducts wholesaler stock, assigns van, and triggers auto warehouse restock', () => {
  const initial = createInitialState();

  // Place a large enough order of OIL-204 to drop Metroline or Northgate below threshold (25)
  const placed = placeShopOrder(initial, {
    regionId: 'reg-north',
    shopId: 'shop-nm-3',
    items: [{ sku: 'OIL-204', quantity: 20 }],
  });
  assert.equal(placed.ok, true);
  assert.ok(placed.data);

  const assignedWholesalerId = placed.data.wholesalerId;
  const availableVan = placed.state.vans.find(
    (v) => v.wholesalerId === assignedWholesalerId && v.status === 'available'
  );
  assert.ok(availableVan);

  const stockBefore = placed.state.wholesalers.find((w) => w.id === assignedWholesalerId)!.depotStock['OIL-204'];

  const dispatched = dispatchShopOrder(placed.state, 'reg-north', placed.data.id, availableVan.id);
  assert.equal(dispatched.ok, true);
  assert.ok(dispatched.data);

  const stockAfter = dispatched.state.wholesalers.find((w) => w.id === assignedWholesalerId)!.depotStock['OIL-204'];
  assert.equal(stockAfter, stockBefore - 20);
  assert.equal(dispatched.data.order.status, 'out_for_delivery');

  const updatedVan = dispatched.state.vans.find((v) => v.id === availableVan.id)!;
  assert.equal(updatedVan.status, 'on_route');
  assert.equal(updatedVan.activeOrderId, placed.data.id);

  // Stock dropped below 25 so autoRestockOrder must be generated at Regional Warehouse
  assert.ok(dispatched.data.autoRestockOrder);
  assert.equal(dispatched.data.autoRestockOrder.trigger, 'auto_threshold');
  assert.equal(dispatched.data.autoRestockOrder.items[0].sku, 'OIL-204');
});

test('deliverShopOrder marks delivered and releases supply van', () => {
  const initial = createInitialState();
  const res = deliverShopOrder(initial, 'reg-north', 'ORD-1001', 'shop_app');
  assert.equal(res.ok, true);
  assert.equal(res.data?.status, 'delivered');

  const van = res.state.vans.find((v) => v.id === 'van-nm-1')!;
  assert.equal(van.status, 'available');
  assert.equal(van.activeOrderId, null);
  assert.equal(van.completedDeliveries, 15);
});

test('fulfillWarehouseOrder transfers bulk stock from regional warehouse to wholesaler depot', () => {
  const initial = createInitialState();
  const northBefore = initial.regions.find((r) => r.id === 'reg-north')!.warehouseStock['BEV-412'];
  const depotBefore = initial.wholesalers.find((w) => w.id === 'whs-nm-1')!.depotStock['BEV-412'];

  const fulfilled = fulfillWarehouseOrder(initial, 'reg-north', 'WPO-2001');
  assert.equal(fulfilled.ok, true);
  assert.equal(fulfilled.data?.status, 'fulfilled');

  const northAfter = fulfilled.state.regions.find((r) => r.id === 'reg-north')!.warehouseStock['BEV-412'];
  const depotAfter = fulfilled.state.wholesalers.find((w) => w.id === 'whs-nm-1')!.depotStock['BEV-412'];

  assert.equal(northAfter, northBefore - 60);
  assert.equal(depotAfter, depotBefore + 60);
});

test('addCentralProduct propagates new SKU to all regional warehouses and wholesalers', () => {
  const initial = createInitialState();
  const added = addCentralProduct(initial, {
    sku: 'GRN-777',
    name: 'Organic Red Lentils',
    category: 'Grains',
    unitLabel: '20 kg sack',
    wholesalePrice: 38,
    warehouseCost: 27,
    initialWarehouseStock: 120,
  });

  assert.equal(added.ok, true);
  assert.equal(added.state.products.length, initial.products.length + 1);
  for (const reg of added.state.regions) {
    assert.equal(reg.warehouseStock['GRN-777'], 120);
  }
  for (const whs of added.state.wholesalers) {
    assert.equal(whs.depotStock['GRN-777'], 30);
  }
});

test('inbound shipments, manual restocks, policy & regional settings, and metrics work accurately', () => {
  let state = createInitialState();

  const inbound = receiveWarehouseInbound(state, 'reg-north', 'GRN-101', 100);
  assert.equal(inbound.ok, true);
  state = inbound.state;
  assert.equal(state.regions[0].warehouseStock['GRN-101'], 340);

  const manualRestock = createWarehouseRestockOrder(state, 'reg-north', 'whs-nm-2', [
    { sku: 'GRN-101', quantity: 50 },
  ]);
  assert.equal(manualRestock.ok, true);
  state = manualRestock.state;

  const pol = updateCentralPolicy(state, { globalReorderThreshold: 30, standardRestockBatch: 75 });
  assert.equal(pol.ok, true);
  state = pol.state;
  assert.equal(state.policy.globalReorderThreshold, 30);

  const regSet = updateRegionSettings(state, 'reg-north', { autoRouteOrders: false });
  assert.equal(regSet.ok, true);
  state = regSet.state;
  assert.equal(state.regions[0].autoRouteOrders, false);

  const metrics = computeNetworkMetrics(state);
  assert.equal(metrics.totalRegions, 3);
  assert.equal(metrics.vansOnRoute, 1);
  assert.ok(metrics.warehouseTotalUnits > 0);
});
