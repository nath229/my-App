import { useCallback, useEffect, useState } from 'react';
import {
  Globe,
  Menu,
  RotateCcw,
  Server,
  Smartphone,
  Truck,
  Warehouse,
  X,
} from 'lucide-react';
import { supplyChainApi } from './api/client';
import { CentralServerView } from './components/CentralServerView';
import { RegionalHubView } from './components/RegionalHubView';
import { RegionalWarehouseView } from './components/RegionalWarehouseView';
import { ShopAndroidAppView } from './components/ShopAndroidAppView';
import { WholesalerDispatchView } from './components/WholesalerDispatchView';
import type { ProductCategory, SupplyChainState } from './core/types';

type WorkspaceTab = 'central' | 'regional' | 'android' | 'wholesaler' | 'warehouse';

interface ToastBanner {
  kind: 'success' | 'error';
  message: string;
}

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  description: string;
  icon: typeof Globe;
}> = [
  { id: 'central', label: 'Central Server', description: 'Global policy & catalog', icon: Globe },
  { id: 'regional', label: 'Regional Hub', description: 'Routing & network map', icon: Server },
  { id: 'android', label: 'Shop Android App', description: 'Grocery owner mobile app', icon: Smartphone },
  { id: 'wholesaler', label: 'Wholesalers & Vans', description: 'Orders & fleet dispatch', icon: Truck },
  { id: 'warehouse', label: 'Regional Warehouse', description: 'Bulk stock & transfers', icon: Warehouse },
];

export default function App() {
  const [state, setState] = useState<SupplyChainState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'android-app') return 'android';
    return 'central';
  });
  const [selectedRegionId, setSelectedRegionId] = useState<string>('reg-north');
  const [fullScreenAndroid, setFullScreenAndroid] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('fullscreen') === '1';
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastBanner | null>(null);

  const showToast = useCallback((kind: 'success' | 'error', message: string) => {
    setToast({ kind, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const fetchState = useCallback(async () => {
    try {
      setLoadError(null);
      const res = await supplyChainApi.getState();
      if (res.state) {
        setState(res.state);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to reach central server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  async function handleAddProduct(input: {
    sku: string;
    name: string;
    category: ProductCategory;
    unitLabel: string;
    wholesalePrice: number;
    warehouseCost: number;
    initialWarehouseStock: number;
  }): Promise<boolean> {
    setBusyAction('add-product');
    try {
      const res = await supplyChainApi.addCentralProduct(input);
      if (res.state) setState(res.state);
      showToast('success', `Synced ${input.sku} (${input.name}) across all regional warehouses and shop apps.`);
      return true;
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to add product.');
      return false;
    } finally {
      setBusyAction(null);
    }
  }

  async function handleUpdatePolicy(patch: {
    globalReorderThreshold: number;
    standardRestockBatch: number;
    autoSyncCatalog: boolean;
  }): Promise<void> {
    setBusyAction('policy');
    try {
      const res = await supplyChainApi.updateCentralPolicy(patch);
      if (res.state) setState(res.state);
      showToast('success', 'Central automation policy synchronized to all regional servers.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update policy.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleToggleRegionSettings(
    regionId: string,
    patch: { autoRouteOrders?: boolean; autoReplenishWholesalers?: boolean }
  ): Promise<void> {
    setBusyAction('region-settings');
    try {
      const res = await supplyChainApi.updateRegionSettings(regionId, patch);
      if (res.state) setState(res.state);
      showToast('success', 'Regional server automation settings updated.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update regional settings.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handlePlaceShopOrder(input: {
    regionId: string;
    shopId: string;
    items: Array<{ sku: string; quantity: number }>;
    notes?: string;
  }): Promise<boolean> {
    setBusyAction('place-order');
    try {
      const res = await supplyChainApi.placeShopOrder(input.regionId, {
        shopId: input.shopId,
        items: input.items,
        notes: input.notes,
      });
      if (res.state) setState(res.state);
      showToast(
        'success',
        `Android order ${res.order?.id ?? ''} submitted and routed to regional wholesaler.`
      );
      return true;
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to place order.');
      return false;
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDispatchOrder(regionId: string, orderId: string, vanId: string): Promise<void> {
    setBusyAction(`dispatch-${orderId}`);
    try {
      const res = await supplyChainApi.dispatchShopOrder(regionId, orderId, vanId);
      if (res.state) setState(res.state);
      const restockNote = res.autoRestockOrder
        ? ` Auto-replenishment ${res.autoRestockOrder.id} queued at Regional Warehouse.`
        : '';
      showToast('success', `Supply van dispatched for ${orderId}.${restockNote}`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to dispatch supply van.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDeliverOrder(
    regionId: string,
    orderId: string,
    confirmedBy: 'van_driver' | 'shop_app' = 'van_driver'
  ): Promise<void> {
    setBusyAction(`deliver-${orderId}`);
    try {
      const res = await supplyChainApi.deliverShopOrder(regionId, orderId, confirmedBy);
      if (res.state) setState(res.state);
      showToast('success', `Order ${orderId} marked delivered and supply van released.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to complete delivery.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRequestWarehouseRestock(
    regionId: string,
    wholesalerId: string,
    items: Array<{ sku: string; quantity: number }>
  ): Promise<void> {
    setBusyAction(`restock-${items[0]?.sku ?? 'batch'}`);
    try {
      const res = await supplyChainApi.createWarehouseRestockOrder(regionId, wholesalerId, items);
      if (res.state) setState(res.state);
      showToast(
        'success',
        `Restock order ${res.warehouseOrder?.id ?? ''} queued at Regional Warehouse.`
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to request restock.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleFulfillWarehouseOrder(regionId: string, orderId: string): Promise<void> {
    setBusyAction(`fulfill-${orderId}`);
    try {
      const res = await supplyChainApi.fulfillWarehouseOrder(regionId, orderId);
      if (res.state) setState(res.state);
      showToast('success', `Regional Warehouse fulfilled ${orderId} and credited wholesaler depot stock.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to fulfill warehouse order.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleReceiveInbound(
    regionId: string,
    sku: string,
    quantity: number
  ): Promise<boolean> {
    setBusyAction('inbound');
    try {
      const res = await supplyChainApi.receiveWarehouseInbound(regionId, sku, quantity);
      if (res.state) setState(res.state);
      showToast('success', `Added ${quantity} inbound units of ${sku} to regional warehouse stock.`);
      return true;
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to log inbound receipt.');
      return false;
    } finally {
      setBusyAction(null);
    }
  }

  async function handleResetDemo(): Promise<void> {
    setBusyAction('reset');
    try {
      const res = await supplyChainApi.resetDemo();
      if (res.state) setState(res.state);
      showToast('success', 'Network state reset to baseline seed data.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to reset data.');
    } finally {
      setBusyAction(null);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="h-5 w-44 bg-slate-200 rounded animate-pulse" />
          <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
          <div className="h-4 w-3/4 bg-slate-100 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (loadError || !state) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3">
          <h1 className="text-lg font-semibold text-slate-900">Central Server Unreachable</h1>
          <p className="text-sm text-slate-600">{loadError ?? 'Unable to load supply chain state.'}</p>
          <button
            type="button"
            onClick={fetchState}
            className="h-10 px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const activeRegion = state.regions.find((r) => r.id === selectedRegionId) ?? state.regions[0];

  // Standalone full-screen Android mode
  if (activeTab === 'android' && fullScreenAndroid) {
    return (
      <ShopAndroidAppView
        state={state}
        regionId={activeRegion.id}
        busyAction={busyAction}
        fullScreenAndroid={true}
        onToggleFullScreen={setFullScreenAndroid}
        onPlaceOrder={handlePlaceShopOrder}
        onConfirmDelivery={(regId, ordId) => handleDeliverOrder(regId, ordId, 'shop_app')}
        onOpenWholesalerView={() => {
          setFullScreenAndroid(false);
          setActiveTab('wholesaler');
        }}
      />
    );
  }

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const pendingShopOrdersCount = state.shopOrders.filter(
    (o) => o.regionId === activeRegion.id && o.status === 'pending'
  ).length;
  const pendingWarehouseCount = state.warehouseOrders.filter(
    (wo) => wo.regionId === activeRegion.id && wo.status === 'pending'
  ).length;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
          Meridian Supply
        </span>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden w-10 h-10 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Regional Server Scope Selector */}
      <div className="p-4 border-b border-slate-200">
        <label htmlFor="sidebar-region-select" className="block text-xs font-medium text-slate-500 mb-1.5">
          Active Regional Server
        </label>
        <select
          id="sidebar-region-select"
          value={activeRegion.id}
          onChange={(e) => setSelectedRegionId(e.target.value)}
          className="w-full h-9 px-2.5 text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
        >
          {state.regions.map((r) => (
            <option key={r.id} value={r.id}>
              {r.code} · {r.name}
            </option>
          ))}
        </select>
      </div>

      {/* Primary Workspace Navigation */}
      <nav aria-label="Supply chain tiers" className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const counter =
            item.id === 'wholesaler' && pendingShopOrdersCount > 0
              ? pendingShopOrdersCount
              : item.id === 'warehouse' && pendingWarehouseCount > 0
                ? pendingWarehouseCount
                : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileNavOpen(false);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between gap-2 transition-colors ${
                isActive
                  ? 'bg-teal-50 text-teal-900 font-semibold'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-teal-700' : 'text-slate-500'}`}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block text-sm leading-tight truncate">{item.label}</span>
                  <span className="block text-[11px] font-normal text-slate-500 truncate mt-0.5">
                    {item.description}
                  </span>
                </span>
              </span>
              {counter !== null && (
                <span className="text-xs font-mono font-semibold tabular-nums text-amber-700 shrink-0">
                  {counter}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Quiet Footer Action */}
      <div className="p-4 border-t border-slate-200 shrink-0">
        <button
          type="button"
          disabled={busyAction === 'reset'}
          onClick={handleResetDemo}
          className="w-full h-9 px-3 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Sample Data
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Operations Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Strict Single-Row Top Bar (Contextual Breadcrumb left, 1 primary CTA right) */}
        <header className="h-16 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-200 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden w-11 h-11 -ml-2 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-700 shrink-0"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-medium text-slate-500 hidden sm:inline whitespace-nowrap">
                {activeTab === 'central' ? 'Central Network' : activeRegion.name}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {activeNavMeta.label}
              </h1>
            </nav>
          </div>

          <div className="shrink-0">
            {activeTab !== 'android' ? (
              <button
                type="button"
                onClick={() => setActiveTab('android')}
                className="h-9 px-4 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Open Shop Android App
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('wholesaler')}
                className="h-9 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Wholesaler Dispatch
              </button>
            )}
          </div>
        </header>

        {/* Live Action Feedback Toast */}
        {toast && (
          <div className="px-4 sm:px-6 lg:px-8 pt-4">
            <div
              role="status"
              className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
                toast.kind === 'error'
                  ? 'bg-red-50 border-red-200 text-red-800'
                  : 'bg-teal-50 border-teal-200 text-teal-900'
              }`}
            >
              <span>{toast.message}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss message"
                className="text-current opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Active Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {activeTab === 'central' && (
            <CentralServerView
              state={state}
              busyAction={busyAction}
              onSelectRegion={(regId, targetTab) => {
                setSelectedRegionId(regId);
                setActiveTab(targetTab);
              }}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onAddProduct={handleAddProduct}
              onUpdatePolicy={handleUpdatePolicy}
            />
          )}

          {activeTab === 'regional' && (
            <RegionalHubView
              state={state}
              regionId={activeRegion.id}
              busyAction={busyAction}
              onToggleSettings={handleToggleRegionSettings}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'android' && (
            <ShopAndroidAppView
              state={state}
              regionId={activeRegion.id}
              busyAction={busyAction}
              fullScreenAndroid={false}
              onToggleFullScreen={setFullScreenAndroid}
              onPlaceOrder={handlePlaceShopOrder}
              onConfirmDelivery={(regId, ordId) => handleDeliverOrder(regId, ordId, 'shop_app')}
              onOpenWholesalerView={() => setActiveTab('wholesaler')}
            />
          )}

          {activeTab === 'wholesaler' && (
            <WholesalerDispatchView
              state={state}
              regionId={activeRegion.id}
              busyAction={busyAction}
              onDispatchOrder={handleDispatchOrder}
              onDeliverOrder={(regId, ordId) => handleDeliverOrder(regId, ordId, 'van_driver')}
              onRequestWarehouseRestock={handleRequestWarehouseRestock}
              onNavigateWarehouse={() => setActiveTab('warehouse')}
            />
          )}

          {activeTab === 'warehouse' && (
            <RegionalWarehouseView
              state={state}
              regionId={activeRegion.id}
              busyAction={busyAction}
              onFulfillWarehouseOrder={handleFulfillWarehouseOrder}
              onReceiveInbound={handleReceiveInbound}
            />
          )}
        </main>
      </div>
    </div>
  );
}
