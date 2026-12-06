import { useState, type FormEvent } from 'react';
import { ArrowRight, Plus, RefreshCw, Server, Smartphone, Truck, Warehouse } from 'lucide-react';
import { computeNetworkMetrics, PRODUCT_CATEGORIES } from '../core/supplyChainEngine';
import type { ProductCategory, SupplyChainState } from '../core/types';
import { ProductImage } from './ProductImage';

interface CentralServerViewProps {
  state: SupplyChainState;
  busyAction: string | null;
  onSelectRegion: (regionId: string, targetTab: 'regional' | 'warehouse' | 'wholesaler') => void;
  onNavigateTab: (tab: 'central' | 'regional' | 'android' | 'wholesaler' | 'warehouse') => void;
  onAddProduct: (input: {
    sku: string;
    name: string;
    category: ProductCategory;
    unitLabel: string;
    wholesalePrice: number;
    warehouseCost: number;
    initialWarehouseStock: number;
  }) => Promise<boolean>;
  onUpdatePolicy: (patch: {
    globalReorderThreshold: number;
    standardRestockBatch: number;
    autoSyncCatalog: boolean;
  }) => Promise<void>;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function CentralServerView({
  state,
  busyAction,
  onSelectRegion,
  onNavigateTab,
  onAddProduct,
  onUpdatePolicy,
}: CentralServerViewProps) {
  const metrics = computeNetworkMetrics(state);
  const [showAddForm, setShowAddForm] = useState(false);

  // Add SKU form state
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Grains');
  const [unitLabel, setUnitLabel] = useState('Case of 12');
  const [wholesalePrice, setWholesalePrice] = useState('45');
  const [warehouseCost, setWarehouseCost] = useState('32');
  const [initialStock, setInitialStock] = useState('160');
  const [formError, setFormError] = useState<string | null>(null);

  // Policy form state
  const [threshold, setThreshold] = useState(String(state.policy.globalReorderThreshold));
  const [batchSize, setBatchSize] = useState(String(state.policy.standardRestockBatch));
  const [autoSync, setAutoSync] = useState(state.policy.autoSyncCatalog);
  const [policyError, setPolicyError] = useState<string | null>(null);

  async function handleCreateProduct(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const trimmedSku = sku.trim().toUpperCase();
    const trimmedName = name.trim();
    if (!trimmedSku || !trimmedName) {
      setFormError('Enter both a product SKU and product name.');
      return;
    }
    const wp = Number(wholesalePrice);
    const wc = Number(warehouseCost);
    const initQty = Number(initialStock);
    if (!Number.isFinite(wp) || wp <= 0 || !Number.isFinite(wc) || wc <= 0 || wc > wp) {
      setFormError('Warehouse cost must be positive and less than or equal to wholesale price.');
      return;
    }
    const ok = await onAddProduct({
      sku: trimmedSku,
      name: trimmedName,
      category,
      unitLabel: unitLabel.trim() || 'Case of 12',
      wholesalePrice: wp,
      warehouseCost: wc,
      initialWarehouseStock: initQty,
    });
    if (ok) {
      setSku('');
      setName('');
      setShowAddForm(false);
    }
  }

  async function handleSavePolicy(e: FormEvent) {
    e.preventDefault();
    setPolicyError(null);
    const t = Number(threshold);
    const b = Number(batchSize);
    if (!Number.isFinite(t) || t < 5 || t > 200) {
      setPolicyError('Reorder threshold must be between 5 and 200 units.');
      return;
    }
    if (!Number.isFinite(b) || b < 10 || b > 500) {
      setPolicyError('Restock batch size must be between 10 and 500 units.');
      return;
    }
    await onUpdatePolicy({
      globalReorderThreshold: t,
      standardRestockBatch: b,
      autoSyncCatalog: autoSync,
    });
  }

  return (
    <div className="space-y-8">
      {/* KPI Overview Strip */}
      <section aria-label="Network summary metrics">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Regional Servers</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900 font-mono tabular-nums">
              {metrics.totalRegions}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {state.shops.length} shops · {state.wholesalers.length} wholesalers
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Active Shop Orders</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900 font-mono tabular-nums">
              {metrics.activeShopOrders}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {metrics.deliveredOrders} delivered · ${metrics.totalOrderRevenue.toLocaleString()} volume
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Supply Vans Active</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900 font-mono tabular-nums">
              {metrics.vansOnRoute}
              <span className="text-lg font-normal text-slate-400">/{metrics.totalVans}</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Delivering to local grocery shops
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Regional Warehouse Stock</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900 font-mono tabular-nums">
              {metrics.warehouseTotalUnits.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-amber-700 font-medium">
              {metrics.pendingWarehouseOrders} pending wholesaler restocks
            </p>
          </div>
        </div>
      </section>

      {/* Automated Supply Chain Flow Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Automated Supply Chain Pipeline</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Orders flow automatically from shop owner Android devices through regional servers to wholesalers and warehouses.
            </p>
          </div>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            Last catalog sync {formatTime(state.policy.lastSyncedAt)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onNavigateTab('android')}
            className="text-left p-4 rounded-lg border border-slate-200 hover:border-teal-600 hover:bg-teal-50/30 transition-colors group"
          >
            <div className="flex items-center justify-between text-teal-700 mb-2">
              <Smartphone className="w-5 h-5" aria-hidden="true" />
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 transition-colors" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-900">1. Shop Android App</p>
            <p className="text-xs text-slate-600 mt-1">
              {state.shops.length} local grocery shops submit restock orders on mobile.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('regional')}
            className="text-left p-4 rounded-lg border border-slate-200 hover:border-teal-600 hover:bg-teal-50/30 transition-colors group"
          >
            <div className="flex items-center justify-between text-teal-700 mb-2">
              <Server className="w-5 h-5" aria-hidden="true" />
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 transition-colors" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-900">2. Regional Servers</p>
            <p className="text-xs text-slate-600 mt-1">
              {state.regions.length} hubs route shop orders and watch depot stock thresholds.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('wholesaler')}
            className="text-left p-4 rounded-lg border border-slate-200 hover:border-teal-600 hover:bg-teal-50/30 transition-colors group"
          >
            <div className="flex items-center justify-between text-teal-700 mb-2">
              <Truck className="w-5 h-5" aria-hidden="true" />
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 transition-colors" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-900">3. Wholesalers & Supply Vans</p>
            <p className="text-xs text-slate-600 mt-1">
              {state.wholesalers.length} depots process orders and deliver with {metrics.totalVans} vans.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('warehouse')}
            className="text-left p-4 rounded-lg border border-slate-200 hover:border-teal-600 hover:bg-teal-50/30 transition-colors group"
          >
            <div className="flex items-center justify-between text-teal-700 mb-2">
              <Warehouse className="w-5 h-5" aria-hidden="true" />
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 transition-colors" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-slate-900">4. Regional Warehouses</p>
            <p className="text-xs text-slate-600 mt-1">
              Bulk stock storage fulfills wholesaler replenishment orders regionally.
            </p>
          </button>
        </div>
      </section>

      {/* Regional Servers Table & Global Policy Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Regional Servers</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Autonomous regional nodes managed by the central server
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Region</th>
                  <th className="py-3 px-3">Automation</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Orders</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Warehouse</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Vans</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {state.regions.map((region) => {
                  const rm = computeNetworkMetrics(state, region.id);
                  return (
                    <tr key={region.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-900">{region.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5 font-mono">
                          {region.code} · {region.hubCity}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                        <div>Routing: {region.autoRouteOrders ? 'Auto' : 'Manual'}</div>
                        <div className="text-slate-500">
                          Restock: {region.autoReplenishWholesalers ? 'Auto' : 'Manual'}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs text-slate-900 whitespace-nowrap">
                        {rm.activeShopOrders} active
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs text-slate-900 whitespace-nowrap">
                        {rm.warehouseTotalUnits.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {rm.vansOnRoute}/{rm.totalVans}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectRegion(region.id, 'regional')}
                          className="text-xs font-semibold text-teal-700 hover:text-teal-900 whitespace-nowrap"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Global Automation Policy */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Central Automation Policy</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Thresholds enforced across all regional servers when wholesalers dispatch orders.
            </p>

            <form onSubmit={handleSavePolicy} className="mt-5 space-y-4">
              <div>
                <label htmlFor="policy-threshold" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Wholesaler Auto-Reorder Threshold (cases)
                </label>
                <input
                  id="policy-threshold"
                  type="number"
                  min={5}
                  max={200}
                  value={threshold}
                  onChange={(e) => setThreshold(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Auto-creates a Regional Warehouse order whenever a wholesaler falls below this stock level.
                </p>
              </div>

              <div>
                <label htmlFor="policy-batch" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Standard Warehouse Replenishment Batch (cases)
                </label>
                <input
                  id="policy-batch"
                  type="number"
                  min={10}
                  max={500}
                  value={batchSize}
                  onChange={(e) => setBatchSize(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={autoSync}
                  onChange={(e) => setAutoSync(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <span>Propagate catalog updates to regional servers instantly</span>
              </label>

              {policyError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">
                  {policyError}
                </p>
              )}

              <button
                type="submit"
                disabled={busyAction === 'policy'}
                className="w-full h-10 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                {busyAction === 'policy' ? 'Syncing policy…' : 'Sync Policy to Regions'}
              </button>
            </form>
          </div>
        </section>
      </div>

      {/* Master Product Catalog + Add Product */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Master Product Catalog</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Centrally governed SKUs synced to every Regional Warehouse and Shop Owner Android App
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="h-9 px-3.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            {showAddForm ? 'Close Form' : 'Add Master SKU'}
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleCreateProduct}
            className="p-5 border-b border-slate-200 bg-slate-50/70 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="sku-input" className="block text-xs font-medium text-slate-700 mb-1">
                  SKU Code
                </label>
                <input
                  id="sku-input"
                  type="text"
                  required
                  placeholder="e.g. GRN-705"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full h-9 px-3 text-sm font-mono uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="prod-name-input" className="block text-xs font-medium text-slate-700 mb-1">
                  Product Name
                </label>
                <input
                  id="prod-name-input"
                  type="text"
                  required
                  placeholder="e.g. Organic Red Lentils"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label htmlFor="prod-cat-select" className="block text-xs font-medium text-slate-700 mb-1">
                  Category
                </label>
                <select
                  id="prod-cat-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProductCategory)}
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="prod-unit-input" className="block text-xs font-medium text-slate-700 mb-1">
                  Unit Packaging
                </label>
                <input
                  id="prod-unit-input"
                  type="text"
                  required
                  value={unitLabel}
                  onChange={(e) => setUnitLabel(e.target.value)}
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label htmlFor="prod-wh-price" className="block text-xs font-medium text-slate-700 mb-1">
                  Shop Wholesale Price ($)
                </label>
                <input
                  id="prod-wh-price"
                  type="number"
                  min={1}
                  step="0.5"
                  required
                  value={wholesalePrice}
                  onChange={(e) => setWholesalePrice(e.target.value)}
                  className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label htmlFor="prod-cost" className="block text-xs font-medium text-slate-700 mb-1">
                  Warehouse Cost ($)
                </label>
                <input
                  id="prod-cost"
                  type="number"
                  min={1}
                  step="0.5"
                  required
                  value={warehouseCost}
                  onChange={(e) => setWarehouseCost(e.target.value)}
                  className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div>
                <label htmlFor="prod-seed-stock" className="block text-xs font-medium text-slate-700 mb-1">
                  Initial Stock / Warehouse
                </label>
                <input
                  id="prod-seed-stock"
                  type="number"
                  min={20}
                  max={2000}
                  required
                  value={initialStock}
                  onChange={(e) => setInitialStock(e.target.value)}
                  className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>

            {formError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">
                {formError}
              </p>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="h-9 px-4 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyAction === 'add-product'}
                className="h-9 px-4 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                {busyAction === 'add-product' ? 'Distributing SKU…' : 'Publish & Sync to All Regions'}
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-5">Product</th>
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Shop Price</th>
                <th className="py-3 px-4 text-right">Warehouse Cost</th>
                <th className="py-3 px-5 text-right">Total Regional Warehouse Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {state.products.map((product) => {
                const totalWh = state.regions.reduce(
                  (sum, r) => sum + (r.warehouseStock[product.sku] ?? 0),
                  0
                );
                return (
                  <tr key={product.sku} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-8 rounded-md overflow-hidden border border-slate-200 shrink-0 bg-slate-100">
                          <ProductImage src={product.imageUrl} alt={product.name} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 truncate">{product.name}</div>
                          <div className="text-xs text-slate-500">{product.unitLabel}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">{product.sku}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{product.category}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                      ${product.wholesalePrice.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                      ${product.warehouseCost.toFixed(2)}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums font-medium text-slate-900">
                      {totalWh.toLocaleString()} units
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Network Audit Feed */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Central Event Ledger</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time sync events across Android shop apps, regional servers, supply vans, and warehouses
          </p>
        </div>
        <ul className="divide-y divide-slate-100">
          {state.activityLog.slice(0, 8).map((evt) => {
            const regionCode = evt.regionId
              ? state.regions.find((r) => r.id === evt.regionId)?.code ?? evt.regionId
              : 'CENTRAL';
            return (
              <li key={evt.id} className="px-5 py-3 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <span className="font-medium text-slate-900">{evt.title}</span>
                  <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                  <span className="text-slate-600 text-xs">{evt.detail}</span>
                </div>
                <div className="text-xs text-slate-500 font-mono tabular-nums shrink-0">
                  {regionCode} · {formatTime(evt.timestamp)}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
