import { useState, type FormEvent } from 'react';
import { ArrowDownToLine, CheckCircle2, PackageCheck } from 'lucide-react';
import type { SupplyChainState } from '../core/types';
import { ProductImage } from './ProductImage';

interface RegionalWarehouseViewProps {
  state: SupplyChainState;
  regionId: string;
  busyAction: string | null;
  onFulfillWarehouseOrder: (regionId: string, orderId: string) => Promise<void>;
  onReceiveInbound: (regionId: string, sku: string, quantity: number) => Promise<boolean>;
}

export function RegionalWarehouseView({
  state,
  regionId,
  busyAction,
  onFulfillWarehouseOrder,
  onReceiveInbound,
}: RegionalWarehouseViewProps) {
  const region = state.regions.find((r) => r.id === regionId) ?? state.regions[0];
  const warehouseOrders = state.warehouseOrders.filter((wo) => wo.regionId === region.id);
  const pendingOrders = warehouseOrders.filter((wo) => wo.status === 'pending');
  const fulfilledOrders = warehouseOrders.filter((wo) => wo.status === 'fulfilled');

  const [inboundSku, setInboundSku] = useState(state.products[0]?.sku ?? '');
  const [inboundQty, setInboundQty] = useState('120');
  const [inboundError, setInboundError] = useState<string | null>(null);

  const totalBulkUnits = Object.values(region.warehouseStock).reduce((s, n) => s + n, 0);
  const totalBulkValue = state.products.reduce(
    (sum, p) => sum + (region.warehouseStock[p.sku] ?? 0) * p.warehouseCost,
    0
  );

  async function handleInboundSubmit(e: FormEvent) {
    e.preventDefault();
    setInboundError(null);
    const qty = Number(inboundQty);
    if (!inboundSku) {
      setInboundError('Select a product SKU.');
      return;
    }
    if (!Number.isFinite(qty) || qty < 1 || qty > 5000) {
      setInboundError('Enter a valid inbound quantity between 1 and 5,000 units.');
      return;
    }
    const ok = await onReceiveInbound(region.id, inboundSku, qty);
    if (ok) {
      setInboundQty('120');
    }
  }

  return (
    <div className="space-y-6">
      {/* Warehouse Overview Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Regional Warehouse Facility</p>
          <p className="text-base font-semibold text-slate-900 mt-1.5">{region.warehouseName}</p>
          <p className="text-xs text-slate-500 mt-0.5 font-mono">
            Server {region.code} · {region.hubCity}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Bulk Inventory</p>
          <p className="text-3xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
            {totalBulkUnits.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            Value ${totalBulkValue.toLocaleString()} across {state.products.length} SKUs
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Wholesaler Orders Queue</p>
          <p className="text-3xl font-semibold font-mono tabular-nums text-amber-700 mt-1">
            {pendingOrders.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {fulfilledOrders.length} bulk transfers completed
          </p>
        </div>
      </section>

      {/* Incoming Wholesaler Restock Orders */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Wholesaler Restock Orders</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Process automated threshold triggers and manual replenishment requests from regional wholesalers
          </p>
        </div>

        {warehouseOrders.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No wholesaler replenishment orders in {region.name} yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {warehouseOrders.map((wo) => {
              const wholesaler = state.wholesalers.find((w) => w.id === wo.wholesalerId);
              const insufficient = wo.items.some(
                (item) => (region.warehouseStock[item.sku] ?? 0) < item.quantity
              );
              return (
                <div
                  key={wo.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-mono font-bold text-slate-900">{wo.id}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-900">
                        {wholesaler?.name ?? wo.wholesalerId}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-xs text-slate-500">
                        {wo.trigger === 'auto_threshold' ? 'Auto-threshold trigger' : 'Manual wholesaler request'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {wo.items
                        .map((item) => {
                          const p = state.products.find((pr) => pr.sku === item.sku);
                          return `${item.quantity} × ${p?.name ?? item.sku}`;
                        })
                        .join(' · ')}
                    </p>
                    {insufficient && wo.status === 'pending' && (
                      <p className="text-xs text-red-700 font-medium">
                        Warehouse stock is below requested bulk quantity. Log an inbound shipment below first.
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                      ${wo.totalCost.toLocaleString()}
                    </span>

                    {wo.status === 'pending' ? (
                      <button
                        type="button"
                        disabled={insufficient || busyAction === `fulfill-${wo.id}`}
                        onClick={() => onFulfillWarehouseOrder(region.id, wo.id)}
                        className="h-9 px-4 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                      >
                        <PackageCheck className="w-4 h-4" aria-hidden="true" />
                        {busyAction === `fulfill-${wo.id}` ? 'Transferring…' : 'Process & Transfer Stock'}
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        Transferred to Depot
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Regional Warehouse Bulk Stock + Inbound Shipment Form */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">Regional Bulk Stock Ledger</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Master inventory managed inside {region.warehouseName}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Product</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4 text-right">Bulk Units</th>
                  <th className="py-3 px-4 text-right">Unit Cost</th>
                  <th className="py-3 px-5 text-right">Stock Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {state.products.map((product) => {
                  const qty = region.warehouseStock[product.sku] ?? 0;
                  const isLow = qty < 80;
                  return (
                    <tr key={product.sku} className="hover:bg-slate-50/70">
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-8 rounded-md overflow-hidden border border-slate-200 shrink-0 bg-slate-100">
                            <ProductImage src={product.imageUrl} alt={product.name} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-slate-900 truncate">{product.name}</div>
                            <div className="text-[11px] text-slate-500">{product.unitLabel}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600">{product.sku}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">
                        <span className={isLow ? 'font-bold text-amber-700' : 'font-semibold text-slate-900'}>
                          {qty.toLocaleString()}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600">
                        ${product.warehouseCost.toFixed(2)}
                      </td>
                      <td className="py-3 px-5 text-right font-mono tabular-nums text-xs text-slate-900">
                        ${(qty * product.warehouseCost).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Inbound Manufacturer Shipment Receipt */}
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-base font-semibold text-slate-900">Receive Inbound Shipment</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Log bulk pallets arriving from suppliers into {region.hubCity} warehouse stock.
          </p>

          <form onSubmit={handleInboundSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="inbound-sku-select" className="block text-xs font-medium text-slate-700 mb-1.5">
                Product SKU
              </label>
              <select
                id="inbound-sku-select"
                value={inboundSku}
                onChange={(e) => setInboundSku(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {state.products.map((p) => (
                  <option key={p.sku} value={p.sku}>
                    {p.sku} — {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="inbound-qty-input" className="block text-xs font-medium text-slate-700 mb-1.5">
                Inbound Quantity (cases / sacks)
              </label>
              <input
                id="inbound-qty-input"
                type="number"
                min={1}
                max={5000}
                value={inboundQty}
                onChange={(e) => setInboundQty(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            {inboundError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">
                {inboundError}
              </p>
            )}

            <button
              type="submit"
              disabled={busyAction === 'inbound'}
              className="w-full h-10 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <ArrowDownToLine className="w-4 h-4" aria-hidden="true" />
              {busyAction === 'inbound' ? 'Receiving…' : 'Log Inbound Receipt'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
