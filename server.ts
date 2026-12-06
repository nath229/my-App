import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  addCentralProduct,
  createInitialState,
  createWarehouseRestockOrder,
  deliverShopOrder,
  dispatchShopOrder,
  fulfillWarehouseOrder,
  placeShopOrder,
  receiveWarehouseInbound,
  updateCentralPolicy,
  updateRegionSettings,
} from './src/core/supplyChainEngine.ts';
import type { SupplyChainState } from './src/core/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_FILE = path.resolve(DATA_DIR, 'supply-chain-state.json');

function loadPersistedState(): SupplyChainState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as SupplyChainState;
      if (parsed && Array.isArray(parsed.regions) && Array.isArray(parsed.products)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not load persisted supply chain state, using initial seed:', err);
  }
  return createInitialState();
}

function persistState(nextState: SupplyChainState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const resolved = path.resolve(DATA_DIR, 'supply-chain-state.json');
    if (!resolved.startsWith(DATA_DIR + path.sep)) {
      throw new Error('Invalid persistence path');
    }
    fs.writeFileSync(resolved, JSON.stringify(nextState, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist supply chain state:', err);
  }
}

let systemState: SupplyChainState = loadPersistedState();

function commitState(nextState: SupplyChainState): void {
  systemState = nextState;
  persistState(nextState);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  // Central & Regional Server API
  app.get('/api/system/state', (_req, res) => {
    res.json({ ok: true, state: systemState });
  });

  app.post('/api/system/reset', (_req, res) => {
    const fresh = createInitialState(new Date().toISOString());
    commitState(fresh);
    res.json({ ok: true, state: systemState });
  });

  // Central Server: Add master catalog product & sync to all regional servers
  app.post('/api/central/products', (req, res) => {
    const body = req.body ?? {};
    const result = addCentralProduct(systemState, {
      sku: body.sku,
      name: body.name,
      category: body.category,
      unitLabel: body.unitLabel,
      wholesalePrice: body.wholesalePrice,
      warehouseCost: body.warehouseCost,
      initialWarehouseStock: body.initialWarehouseStock,
    });
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    commitState(result.state);
    res.status(201).json({ ok: true, product: result.data, state: systemState });
  });

  // Central Server: Update global automation & reorder threshold policy
  app.patch('/api/central/policy', (req, res) => {
    const body = req.body ?? {};
    const result = updateCentralPolicy(systemState, {
      globalReorderThreshold: body.globalReorderThreshold,
      standardRestockBatch: body.standardRestockBatch,
      autoSyncCatalog: body.autoSyncCatalog,
    });
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    commitState(result.state);
    res.json({ ok: true, policy: result.data, state: systemState });
  });

  // Regional Server: Update regional automation toggles
  app.patch('/api/regions/:regionId/settings', (req, res) => {
    const { regionId } = req.params;
    const body = req.body ?? {};
    const result = updateRegionSettings(systemState, regionId, {
      autoRouteOrders: body.autoRouteOrders,
      autoReplenishWholesalers: body.autoReplenishWholesalers,
    });
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    commitState(result.state);
    res.json({ ok: true, state: systemState });
  });

  // Shop Owner Android App -> Regional Server: Place grocery order
  app.post('/api/regions/:regionId/shop-orders', (req, res) => {
    const { regionId } = req.params;
    const body = req.body ?? {};
    const result = placeShopOrder(systemState, {
      regionId,
      shopId: String(body.shopId ?? ''),
      items: Array.isArray(body.items) ? body.items : [],
      notes: typeof body.notes === 'string' ? body.notes : undefined,
      preferredWholesalerId:
        typeof body.preferredWholesalerId === 'string' ? body.preferredWholesalerId : undefined,
    });
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    commitState(result.state);
    res.status(201).json({ ok: true, order: result.data, state: systemState });
  });

  // Wholesaler -> Supply Van: Process shop order and dispatch supply van
  app.post('/api/regions/:regionId/shop-orders/:orderId/dispatch', (req, res) => {
    const { regionId, orderId } = req.params;
    const vanId = String(req.body?.vanId ?? '');
    const result = dispatchShopOrder(systemState, regionId, orderId, vanId);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    commitState(result.state);
    res.json({
      ok: true,
      order: result.data?.order,
      autoRestockOrder: result.data?.autoRestockOrder ?? null,
      state: systemState,
    });
  });

  // Supply Van / Shop Owner Android App: Confirm delivery completed
  app.post('/api/regions/:regionId/shop-orders/:orderId/deliver', (req, res) => {
    const { regionId, orderId } = req.params;
    const confirmedBy = req.body?.confirmedBy === 'shop_app' ? 'shop_app' : 'van_driver';
    const result = deliverShopOrder(systemState, regionId, orderId, confirmedBy);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    commitState(result.state);
    res.json({ ok: true, order: result.data, state: systemState });
  });

  // Wholesaler -> Regional Warehouse: Request bulk stock replenishment
  app.post('/api/regions/:regionId/warehouse-orders', (req, res) => {
    const { regionId } = req.params;
    const body = req.body ?? {};
    const result = createWarehouseRestockOrder(
      systemState,
      regionId,
      String(body.wholesalerId ?? ''),
      Array.isArray(body.items) ? body.items : [],
      'manual_request'
    );
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    commitState(result.state);
    res.status(201).json({ ok: true, warehouseOrder: result.data, state: systemState });
  });

  // Regional Warehouse -> Wholesaler: Process & fulfill bulk restock order
  app.post('/api/regions/:regionId/warehouse-orders/:orderId/fulfill', (req, res) => {
    const { regionId, orderId } = req.params;
    const result = fulfillWarehouseOrder(systemState, regionId, orderId);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    commitState(result.state);
    res.json({ ok: true, warehouseOrder: result.data, state: systemState });
  });

  // Regional Warehouse: Receive inbound manufacturer stock
  app.post('/api/regions/:regionId/warehouse/inbound', (req, res) => {
    const { regionId } = req.params;
    const body = req.body ?? {};
    const result = receiveWarehouseInbound(
      systemState,
      regionId,
      String(body.sku ?? ''),
      Number(body.quantity)
    );
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    commitState(result.state);
    res.json({ ok: true, result: result.data, state: systemState });
  });

  // Serve Vite in dev or built static bundle in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meridian Supply Central & Regional Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Meridian Supply server:', err);
  process.exit(1);
});
