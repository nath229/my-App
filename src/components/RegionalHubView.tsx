import { computeNetworkMetrics } from '../core/supplyChainEngine';
import type { SupplyChainState } from '../core/types';
import { RegionalNetworkMap } from './RegionalNetworkMap';

interface RegionalHubViewProps {
  state: SupplyChainState;
  regionId: string;
  busyAction: string | null;
  onToggleSettings: (
    regionId: string,
    patch: { autoRouteOrders?: boolean; autoReplenishWholesalers?: boolean }
  ) => Promise<void>;
  onNavigateTab: (tab: 'android' | 'wholesaler' | 'warehouse') => void;
}

function formatStatus(status: 'pending' | 'out_for_delivery' | 'delivered'): { label: string; color: string } {
  switch (status) {
    case 'pending':
      return { label: 'Queued for Wholesaler', color: 'text-amber-700' };
    case 'out_for_delivery':
      return { label: 'Out for Delivery', color: 'text-teal-700' };
    case 'delivered':
      return { label: 'Delivered', color: 'text-emerald-700' };
  }
}

export function RegionalHubView({
  state,
  regionId,
  busyAction,
  onToggleSettings,
  onNavigateTab,
}: RegionalHubViewProps) {
  const region = state.regions.find((r) => r.id === regionId) ?? state.regions[0];
  const metrics = computeNetworkMetrics(state, region.id);
  const wholesalers = state.wholesalers.filter((w) => w.regionId === region.id);
  const shops = state.shops.filter((s) => s.regionId === region.id);
  const vans = state.vans.filter((v) => v.regionId === region.id);
  const shopOrders = state.shopOrders.filter((o) => o.regionId === region.id);
  const warehouseOrders = state.warehouseOrders.filter((wo) => wo.regionId === region.id);
  const regionalEvents = state.activityLog.filter((e) => e.regionId === region.id || e.regionId === null);

  return (
    <div className="space-y-6">
      {/* Regional Summary & Automation Controls */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-slate-500">
                Regional Server {region.code} · {region.hubCity}
              </p>
              <h2 className="text-xl font-semibold text-slate-900 mt-1">{region.name}</h2>
              <p className="text-sm text-slate-600 mt-1">
                Manages incoming Android shop orders, automatic wholesaler assignment, supply van routes, and bulk warehouse replenishment for {region.hubCity}.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateTab('android')}
                className="h-9 px-3.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
              >
                Order via Android App
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('wholesaler')}
                className="h-9 px-3.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                Dispatch Vans
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-5 border-t border-slate-100">
            <div>
              <p className="text-xs text-slate-500">Active Shop Orders</p>
              <p className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {metrics.activeShopOrders}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Vans On Route</p>
              <p className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {metrics.vansOnRoute}/{metrics.totalVans}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Warehouse Stock</p>
              <p className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {metrics.warehouseTotalUnits.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Pending Restocks</p>
              <p className="text-2xl font-semibold font-mono tabular-nums text-amber-700 mt-1">
                {metrics.pendingWarehouseOrders}
              </p>
            </div>
          </div>
        </div>

        {/* Regional Server Automation Switches */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Regional Task Automation</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Autonomous rules running on {region.code}
            </p>
          </div>

          <div className="space-y-4 mt-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-900">Auto-Route Shop Orders</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Matches each Android order to the in-stock wholesaler with lowest active queue.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={region.autoRouteOrders}
                aria-label="Toggle auto-route shop orders"
                disabled={busyAction === 'region-settings'}
                onClick={() =>
                  onToggleSettings(region.id, { autoRouteOrders: !region.autoRouteOrders })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                  region.autoRouteOrders ? 'bg-teal-700' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                    region.autoRouteOrders ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-start justify-between gap-3 pt-3 border-t border-slate-100">
              <div>
                <p className="text-sm font-medium text-slate-900">Auto-Replenish Depots</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automatically sends bulk orders to {region.warehouseName} when depot stock drops below {state.policy.globalReorderThreshold} cases.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={region.autoReplenishWholesalers}
                aria-label="Toggle auto-replenish wholesalers"
                disabled={busyAction === 'region-settings'}
                onClick={() =>
                  onToggleSettings(region.id, {
                    autoReplenishWholesalers: !region.autoReplenishWholesalers,
                  })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                  region.autoReplenishWholesalers ? 'bg-teal-700' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                    region.autoReplenishWholesalers ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Live Regional Network Map */}
      <RegionalNetworkMap
        region={region}
        wholesalers={wholesalers}
        shops={shops}
        vans={vans}
        shopOrders={shopOrders}
        warehouseOrders={warehouseOrders}
      />

      {/* Regional Orders Table & Live Regional Log */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Regional Order Routing Table</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Orders received from local grocery shop Android apps in {region.name}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('wholesaler')}
              className="text-xs font-semibold text-teal-700 hover:text-teal-900 whitespace-nowrap"
            >
              Open Wholesaler Dispatch
            </button>
          </div>

          {shopOrders.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-600">No shop orders in {region.name} yet.</p>
              <button
                type="button"
                onClick={() => onNavigateTab('android')}
                className="mt-3 h-9 px-4 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
              >
                Place Order from Shop Android App
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-5">Order</th>
                    <th className="py-3 px-4">Grocery Shop</th>
                    <th className="py-3 px-4">Assigned Wholesaler</th>
                    <th className="py-3 px-4">Supply Van</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {shopOrders.map((order) => {
                    const shop = shops.find((s) => s.id === order.shopId);
                    const wh = wholesalers.find((w) => w.id === order.wholesalerId);
                    const van = order.vanId ? vans.find((v) => v.id === order.vanId) : null;
                    const st = formatStatus(order.status);
                    return (
                      <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-5 font-mono text-xs font-semibold text-slate-900">
                          {order.id}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-900">{shop?.name ?? order.shopId}</div>
                          <div className="text-xs text-slate-500">
                            {order.items.reduce((s, i) => s + i.quantity, 0)} cases
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700">{wh?.name ?? order.wholesalerId}</td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                          {van ? `${van.plateNumber} · ${van.driverName}` : 'Unassigned'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                          ${order.totalAmount.toLocaleString()}
                        </td>
                        <td className={`py-3.5 px-5 text-right text-xs font-semibold ${st.color}`}>
                          {st.label}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">Regional Server Activity</h3>
            <p className="text-xs text-slate-500 mt-0.5">Automated routing & stock alerts</p>
          </div>
          <ul className="divide-y divide-slate-100">
            {regionalEvents.slice(0, 7).map((evt) => (
              <li key={evt.id} className="px-5 py-3">
                <p className="text-xs font-semibold text-slate-900">{evt.title}</p>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{evt.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
