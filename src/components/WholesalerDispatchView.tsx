import { useMemo, useState } from 'react';
import { CheckCircle2, PackagePlus, Truck } from 'lucide-react';
import type { ShopOrderStatus, SupplyChainState } from '../core/types';

interface WholesalerDispatchViewProps {
  state: SupplyChainState;
  regionId: string;
  busyAction: string | null;
  onDispatchOrder: (regionId: string, orderId: string, vanId: string) => Promise<void>;
  onDeliverOrder: (regionId: string, orderId: string) => Promise<void>;
  onRequestWarehouseRestock: (
    regionId: string,
    wholesalerId: string,
    items: Array<{ sku: string; quantity: number }>
  ) => Promise<void>;
  onNavigateWarehouse: () => void;
}

export function WholesalerDispatchView({
  state,
  regionId,
  busyAction,
  onDispatchOrder,
  onDeliverOrder,
  onRequestWarehouseRestock,
  onNavigateWarehouse,
}: WholesalerDispatchViewProps) {
  const region = state.regions.find((r) => r.id === regionId) ?? state.regions[0];
  const wholesalers = useMemo(
    () => state.wholesalers.filter((w) => w.regionId === region.id),
    [state.wholesalers, region.id]
  );

  const [selectedWholesalerId, setSelectedWholesalerId] = useState<string>(wholesalers[0]?.id ?? '');
  const activeWholesaler =
    wholesalers.find((w) => w.id === selectedWholesalerId) ?? wholesalers[0];

  const [statusFilter, setStatusFilter] = useState<'all' | ShopOrderStatus>('all');
  const [selectedVans, setSelectedVans] = useState<Record<string, string>>({});

  const wholesalerVans = useMemo(
    () => state.vans.filter((v) => activeWholesaler && v.wholesalerId === activeWholesaler.id),
    [state.vans, activeWholesaler]
  );
  const availableVans = useMemo(
    () => wholesalerVans.filter((v) => v.status === 'available'),
    [wholesalerVans]
  );

  const orders = useMemo(() => {
    return state.shopOrders.filter((o) => {
      if (!activeWholesaler || o.wholesalerId !== activeWholesaler.id) return false;
      if (statusFilter === 'all') return true;
      return o.status === statusFilter;
    });
  }, [state.shopOrders, activeWholesaler, statusFilter]);

  if (!activeWholesaler) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
        No wholesalers registered for {region.name}.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Wholesaler Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
          {wholesalers.map((w) => {
            const active = w.id === activeWholesaler.id;
            const pendingCount = state.shopOrders.filter(
              (o) => o.wholesalerId === w.id && o.status === 'pending'
            ).length;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setSelectedWholesalerId(w.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {w.name}
                {pendingCount > 0 ? ` (${pendingCount} pending)` : ''}
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-600">
          Manager: <span className="font-semibold text-slate-900">{activeWholesaler.managerName}</span>
          <span className="mx-2 text-slate-300">·</span>
          <span>{activeWholesaler.depotZone}</span>
        </div>
      </div>

      {/* Incoming Shop Orders Queue */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Incoming Shop Orders — {activeWholesaler.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Orders submitted from Shop Owner Android Apps and routed by {region.code}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'pending', label: 'Pending' },
                { id: 'out_for_delivery', label: 'On Van' },
                { id: 'delivered', label: 'Delivered' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No {statusFilter === 'all' ? '' : statusFilter.replace('_', ' ')} shop orders for {activeWholesaler.name}.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {orders.map((order) => {
              const shop = state.shops.find((s) => s.id === order.shopId);
              const assignedVan = order.vanId ? state.vans.find((v) => v.id === order.vanId) : null;
              const chosenVanId = selectedVans[order.id] ?? availableVans[0]?.id ?? '';

              // Check depot stock shortages for this order
              const shortages = order.items.filter(
                (item) => (activeWholesaler.depotStock[item.sku] ?? 0) < item.quantity
              );

              return (
                <div key={order.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-mono font-bold text-slate-900">{order.id}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-900">{shop?.name ?? order.shopId}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-xs text-slate-500">{shop?.neighborhood}</span>
                    </div>

                    <p className="text-xs text-slate-600">
                      {order.items
                        .map((item) => {
                          const p = state.products.find((pr) => pr.sku === item.sku);
                          return `${item.quantity} × ${p?.name ?? item.sku}`;
                        })
                        .join(' · ')}
                    </p>

                    {order.notes && (
                      <p className="text-xs text-slate-500 italic">Note: {order.notes}</p>
                    )}

                    {shortages.length > 0 && order.status === 'pending' && (
                      <p className="text-xs text-red-700 font-medium">
                        Depot short on{' '}
                        {shortages
                          .map((s) => {
                            const p = state.products.find((pr) => pr.sku === s.sku);
                            return `${p?.name ?? s.sku} (have ${activeWholesaler.depotStock[s.sku] ?? 0}, need ${s.quantity})`;
                          })
                          .join(', ')}
                      </p>
                    )}
                  </div>

                  {/* Action Controls */}
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 mr-1">
                      ${order.totalAmount.toLocaleString()}
                    </span>

                    {order.status === 'pending' && (
                      <>
                        {shortages.length > 0 ? (
                          <button
                            type="button"
                            disabled={busyAction === `restock-${order.id}`}
                            onClick={() =>
                              onRequestWarehouseRestock(
                                region.id,
                                activeWholesaler.id,
                                shortages.map((s) => ({
                                  sku: s.sku,
                                  quantity: Math.max(state.policy.standardRestockBatch, s.quantity * 2),
                                }))
                              )
                            }
                            className="h-9 px-3.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <PackagePlus className="w-4 h-4" aria-hidden="true" />
                            Order Missing Stock from Warehouse
                          </button>
                        ) : (
                          <>
                            <label htmlFor={`van-select-${order.id}`} className="sr-only">
                              Assign supply van for {order.id}
                            </label>
                            <select
                              id={`van-select-${order.id}`}
                              value={chosenVanId}
                              onChange={(e) =>
                                setSelectedVans((prev) => ({ ...prev, [order.id]: e.target.value }))
                              }
                              disabled={availableVans.length === 0}
                              className="h-9 px-2.5 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                            >
                              {availableVans.length === 0 ? (
                                <option value="">No available vans</option>
                              ) : (
                                availableVans.map((v) => (
                                  <option key={v.id} value={v.id}>
                                    {v.plateNumber} ({v.driverName})
                                  </option>
                                ))
                              )}
                            </select>

                            <button
                              type="button"
                              disabled={!chosenVanId || busyAction === `dispatch-${order.id}`}
                              onClick={() => onDispatchOrder(region.id, order.id, chosenVanId)}
                              className="h-9 px-4 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                            >
                              <Truck className="w-4 h-4" aria-hidden="true" />
                              {busyAction === `dispatch-${order.id}` ? 'Dispatching…' : 'Dispatch Supply Van'}
                            </button>
                          </>
                        )}
                      </>
                    )}

                    {order.status === 'out_for_delivery' && (
                      <>
                        <span className="text-xs font-mono text-teal-700 font-medium">
                          {assignedVan?.plateNumber} · ETA {assignedVan?.etaMinutes ?? 15}m
                        </span>
                        <button
                          type="button"
                          disabled={busyAction === `deliver-${order.id}`}
                          onClick={() => onDeliverOrder(region.id, order.id)}
                          className="h-9 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                        >
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          {busyAction === `deliver-${order.id}` ? 'Updating…' : 'Mark Delivered'}
                        </button>
                      </>
                    )}

                    {order.status === 'delivered' && (
                      <span className="text-xs font-semibold text-emerald-700">
                        Delivered via {assignedVan?.plateNumber ?? 'Supply Van'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Supply Van Fleet & Depot Inventory Side by Side */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Supply Van Fleet */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">Supply Van Fleet</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {availableVans.length} available · {wholesalerVans.length - availableVans.length} out on shop routes
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Van Plate</th>
                  <th className="py-3 px-4">Driver</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Deliveries</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {wholesalerVans.map((van) => (
                  <tr key={van.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-mono text-xs font-semibold text-slate-900">
                      {van.plateNumber}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      <div>{van.driverName}</div>
                      <div className="text-slate-500">Cap. {van.capacityCases} cases</div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {van.status === 'on_route' ? (
                        <span className="font-semibold text-teal-700">
                          On Route · {van.activeOrderId} ({van.etaMinutes}m)
                        </span>
                      ) : (
                        <span className="text-slate-600">Available at Depot</span>
                      )}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-xs text-slate-900">
                      {van.completedDeliveries}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Wholesaler Depot Stock vs Reorder Threshold */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Wholesaler Depot Stock</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Auto-restock triggers below {state.policy.globalReorderThreshold} cases
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateWarehouse}
              className="text-xs font-semibold text-teal-700 hover:text-teal-900 whitespace-nowrap"
            >
              View Regional Warehouse
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Product</th>
                  <th className="py-3 px-4 text-right">Depot Stock</th>
                  <th className="py-3 px-5 text-right">Warehouse Restock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {state.products.map((product) => {
                  const qty = activeWholesaler.depotStock[product.sku] ?? 0;
                  const isLow = qty < state.policy.globalReorderThreshold;
                  const pendingWpo = state.warehouseOrders.find(
                    (wo) =>
                      wo.status === 'pending' &&
                      wo.wholesalerId === activeWholesaler.id &&
                      wo.items.some((i) => i.sku === product.sku)
                  );
                  return (
                    <tr key={product.sku} className="hover:bg-slate-50/70">
                      <td className="py-3 px-5">
                        <div className="text-xs font-medium text-slate-900">{product.name}</div>
                        <div className="text-[11px] font-mono text-slate-500">{product.sku}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">
                        <span className={isLow ? 'font-bold text-amber-700' : 'text-slate-900'}>
                          {qty} cases
                        </span>
                        {isLow && <div className="text-[11px] text-amber-700">Below threshold</div>}
                      </td>
                      <td className="py-3 px-5 text-right">
                        {pendingWpo ? (
                          <span className="text-xs font-mono text-amber-700 font-medium">
                            Queued ({pendingWpo.id})
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={busyAction === `restock-${product.sku}`}
                            onClick={() =>
                              onRequestWarehouseRestock(region.id, activeWholesaler.id, [
                                { sku: product.sku, quantity: state.policy.standardRestockBatch },
                              ])
                            }
                            className="text-xs font-semibold text-teal-700 hover:text-teal-900 whitespace-nowrap"
                          >
                            + Order {state.policy.standardRestockBatch}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
