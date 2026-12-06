import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Smartphone,
  Store,
  Truck,
  X,
} from 'lucide-react';
import { PRODUCT_CATEGORIES } from '../core/supplyChainEngine';
import type { ProductCategory, SupplyChainState } from '../core/types';
import { ProductImage } from './ProductImage';

interface ShopAndroidAppViewProps {
  state: SupplyChainState;
  regionId: string;
  busyAction: string | null;
  fullScreenAndroid: boolean;
  onToggleFullScreen: (next: boolean) => void;
  onPlaceOrder: (input: {
    regionId: string;
    shopId: string;
    items: Array<{ sku: string; quantity: number }>;
    notes?: string;
  }) => Promise<boolean>;
  onConfirmDelivery: (regionId: string, orderId: string) => Promise<void>;
  onOpenWholesalerView: () => void;
}

type AndroidTab = 'catalog' | 'orders' | 'vans';

export function ShopAndroidAppView({
  state,
  regionId,
  busyAction,
  fullScreenAndroid,
  onToggleFullScreen,
  onPlaceOrder,
  onConfirmDelivery,
  onOpenWholesalerView,
}: ShopAndroidAppViewProps) {
  const region = state.regions.find((r) => r.id === regionId) ?? state.regions[0];
  const regionalShops = useMemo(
    () => state.shops.filter((s) => s.regionId === region.id),
    [state.shops, region.id]
  );

  const [selectedShopId, setSelectedShopId] = useState<string>(regionalShops[0]?.id ?? '');
  const activeShop =
    regionalShops.find((s) => s.id === selectedShopId) ?? regionalShops[0];

  const [androidTab, setAndroidTab] = useState<AndroidTab>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartSheetOpen, setCartSheetOpen] = useState(false);
  const [orderNotes, setOrderNotes] = useState('');
  const [orderError, setOrderError] = useState<string | null>(null);
  const [lastPlacedMessage, setLastPlacedMessage] = useState<string | null>(null);

  const regionalWholesalers = useMemo(
    () => state.wholesalers.filter((w) => w.regionId === region.id),
    [state.wholesalers, region.id]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.products.filter((p) => {
      const catMatch = selectedCategory === 'All' || p.category === selectedCategory;
      const queryMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }, [state.products, searchQuery, selectedCategory]);

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([sku, quantity]) => {
        const product = state.products.find((p) => p.sku === sku);
        return product ? { product, quantity } : null;
      })
      .filter((x): x is { product: (typeof state.products)[number]; quantity: number } => x !== null);
  }, [cart, state.products]);

  const totalCartCases = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalCartPrice = cartItems.reduce(
    (sum, item) => sum + item.quantity * item.product.wholesalePrice,
    0
  );

  const shopOrders = useMemo(
    () =>
      state.shopOrders.filter(
        (o) => o.regionId === region.id && activeShop && o.shopId === activeShop.id
      ),
    [state.shopOrders, region.id, activeShop]
  );

  const activeDeliveries = useMemo(
    () => shopOrders.filter((o) => o.status === 'out_for_delivery'),
    [shopOrders]
  );

  function updateCartQty(sku: string, delta: number) {
    setOrderError(null);
    setLastPlacedMessage(null);
    setCart((prev) => {
      const next = Math.max(0, Math.min(200, (prev[sku] ?? 0) + delta));
      const updated = { ...prev };
      if (next === 0) {
        delete updated[sku];
      } else {
        updated[sku] = next;
      }
      return updated;
    });
  }

  async function handleSubmitOrder() {
    if (!activeShop) return;
    setOrderError(null);
    if (cartItems.length === 0) {
      setOrderError('Add at least one grocery product to your cart.');
      return;
    }

    const ok = await onPlaceOrder({
      regionId: region.id,
      shopId: activeShop.id,
      items: cartItems.map((c) => ({ sku: c.product.sku, quantity: c.quantity })),
      notes: orderNotes.trim() || undefined,
    });

    if (ok) {
      setCart({});
      setOrderNotes('');
      setCartSheetOpen(false);
      setAndroidTab('orders');
      setLastPlacedMessage('Order sent to regional server and assigned to a wholesaler.');
    }
  }

  function getRegionalDepotAvailable(sku: string): number {
    return regionalWholesalers.reduce((sum, w) => sum + (w.depotStock[sku] ?? 0), 0);
  }

  // The Material 3 Android App Surface (used inside desktop handset AND edge-to-edge on mobile / full-screen)
  const androidAppSurface = (
    <div
      className={`relative flex flex-col bg-slate-50 text-slate-900 overflow-hidden ${
        fullScreenAndroid
          ? 'h-[100dvh] md:h-[calc(100dvh-36px)] w-full max-w-lg mx-auto md:border-x md:border-slate-200 bg-slate-50'
          : 'w-full md:w-[404px] h-[740px] rounded-[28px] border-[6px] border-slate-900 shadow-xl shrink-0'
      }`}
      data-testid="android-shop-app"
    >
      {/* Android Material 3 Top App Bar (56px compact) */}
      <header className="h-14 px-4 bg-teal-800 text-white flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Store className="w-5 h-5 text-teal-200 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight truncate">Meridian Shop</p>
            <p className="text-[11px] text-teal-200 truncate">
              {region.code} · {activeShop?.neighborhood ?? region.hubCity}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {fullScreenAndroid && (
            <button
              type="button"
              onClick={() => onToggleFullScreen(false)}
              aria-label="Return to operations console"
              className="md:hidden min-h-[44px] px-2.5 rounded-xl bg-teal-900/60 hover:bg-teal-900 text-teal-100 text-xs font-medium flex items-center gap-1 whitespace-nowrap"
            >
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Console</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setCartSheetOpen(true)}
            aria-label={`Open order cart (${totalCartCases} cases)`}
            className="min-h-[44px] px-3 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span className="font-mono tabular-nums">{totalCartCases}</span>
          </button>
        </div>
      </header>

      {/* Shop Switcher Strip inside Android App */}
      <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <label htmlFor="android-shop-select" className="text-xs font-medium text-slate-500 shrink-0">
          Shop
        </label>
        <select
          id="android-shop-select"
          value={activeShop?.id ?? ''}
          onChange={(e) => {
            setSelectedShopId(e.target.value);
            setLastPlacedMessage(null);
          }}
          className="flex-1 min-w-0 h-9 px-2.5 text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
        >
          {regionalShops.map((shop) => (
            <option key={shop.id} value={shop.id}>
              {shop.name} ({shop.ownerName})
            </option>
          ))}
        </select>
      </div>

      {/* Main Scrollable Android Body */}
      <div className="flex-1 overflow-y-auto pb-24">
        {androidTab === 'catalog' && (
          <div className="p-4 space-y-4">
            {/* Search Box */}
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search wholesale grocery products"
                placeholder="Search rice, milk, olive oil, SKU…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-11 pl-10 pr-3 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1" role="tablist" aria-label="Product categories">
              {(['All', ...PRODUCT_CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[36px] px-3 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-teal-700 text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {orderError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700" role="alert">
                {orderError}
              </div>
            )}

            {/* Wholesale Product Cards */}
            {filteredProducts.length === 0 ? (
              <div className="py-10 text-center bg-white rounded-2xl border border-slate-200 px-4">
                <p className="text-sm font-medium text-slate-800">No matching products</p>
                <p className="text-xs text-slate-500 mt-1">Try a different keyword or category.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                  }}
                  className="mt-3 h-10 px-4 text-xs font-semibold text-teal-700 bg-teal-50 rounded-xl"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredProducts.map((product) => {
                  const qty = cart[product.sku] ?? 0;
                  const regionalAvail = getRegionalDepotAvailable(product.sku);
                  return (
                    <article
                      key={product.sku}
                      className="bg-white border border-slate-200 rounded-2xl p-3 flex gap-3 items-center"
                    >
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 border border-slate-100 shrink-0">
                        <ProductImage src={product.imageUrl} alt={product.name} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-slate-500">
                          {product.category} · <span className="font-mono">{product.sku}</span>
                        </p>
                        <h3 className="text-sm font-semibold text-slate-900 leading-snug mt-0.5 truncate">
                          {product.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {product.unitLabel} · {regionalAvail} in regional depots
                        </p>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
                            ${product.wholesalePrice.toFixed(2)}
                          </span>

                          {qty === 0 ? (
                            <button
                              type="button"
                              onClick={() => updateCartQty(product.sku, 1)}
                              aria-label={`Add ${product.name} to order`}
                              className="min-h-[40px] px-3.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-xl transition-colors whitespace-nowrap"
                            >
                              + Add Case
                            </button>
                          ) : (
                            <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-0.5">
                              <button
                                type="button"
                                onClick={() => updateCartQty(product.sku, -1)}
                                aria-label={`Decrease ${product.name} quantity`}
                                className="w-9 h-9 rounded-lg bg-white text-slate-700 hover:bg-slate-50 flex items-center justify-center shadow-xs"
                              >
                                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <span
                                className="w-8 text-center text-xs font-bold font-mono tabular-nums text-slate-900"
                                aria-label={`${product.name} quantity`}
                              >
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCartQty(product.sku, 1)}
                                aria-label={`Increase ${product.name} quantity`}
                                className="w-9 h-9 rounded-lg bg-teal-700 text-white hover:bg-teal-800 flex items-center justify-center"
                              >
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {androidTab === 'orders' && (
          <div className="p-4 space-y-3">
            {lastPlacedMessage && (
              <div
                className="p-3.5 rounded-2xl bg-teal-50 border border-teal-200 text-xs text-teal-900 flex items-start gap-2.5"
                role="status"
              >
                <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{lastPlacedMessage}</span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Orders for {activeShop?.name}
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {shopOrders.length} total
              </span>
            </div>

            {shopOrders.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center">
                <p className="text-sm font-medium text-slate-800">No orders placed yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Browse wholesale grocery cases and submit an order to your regional server.
                </p>
                <button
                  type="button"
                  onClick={() => setAndroidTab('catalog')}
                  className="mt-4 min-h-[44px] px-4 text-xs font-semibold text-white bg-teal-700 rounded-xl"
                >
                  Browse Catalog
                </button>
              </div>
            ) : (
              shopOrders.map((order) => {
                const wholesaler = state.wholesalers.find((w) => w.id === order.wholesalerId);
                const van = order.vanId ? state.vans.find((v) => v.id === order.vanId) : null;
                return (
                  <article
                    key={order.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-bold text-slate-900">{order.id}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Wholesaler: {wholesaler?.name ?? order.wholesalerId}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          order.status === 'delivered'
                            ? 'text-emerald-700'
                            : order.status === 'out_for_delivery'
                              ? 'text-teal-700'
                              : 'text-amber-700'
                        }`}
                      >
                        {order.status === 'pending'
                          ? 'Queued at Wholesaler'
                          : order.status === 'out_for_delivery'
                            ? `Van En Route · ${van?.etaMinutes ?? 15}m`
                            : 'Delivered'}
                      </span>
                    </div>

                    <ul className="border-t border-slate-100 pt-2.5 space-y-1.5 text-xs text-slate-700">
                      {order.items.map((item) => {
                        const prod = state.products.find((p) => p.sku === item.sku);
                        return (
                          <li key={item.sku} className="flex justify-between gap-2">
                            <span className="truncate">
                              {item.quantity} × {prod?.name ?? item.sku}
                            </span>
                            <span className="font-mono tabular-nums text-slate-600 shrink-0">
                              ${(item.quantity * item.unitPrice).toFixed(2)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>

                    <div className="border-t border-slate-100 pt-2.5 flex items-center justify-between">
                      <span className="text-xs text-slate-500">Order Total</span>
                      <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
                        ${order.totalAmount.toLocaleString()}
                      </span>
                    </div>

                    {order.status === 'out_for_delivery' && van && (
                      <div className="pt-1 space-y-2">
                        <p className="text-xs text-slate-600">
                          Supply Van <span className="font-mono font-semibold">{van.plateNumber}</span> · Driver {van.driverName}
                        </p>
                        <button
                          type="button"
                          disabled={busyAction === `deliver-${order.id}`}
                          onClick={() => onConfirmDelivery(region.id, order.id)}
                          className="w-full min-h-[44px] px-4 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-xl transition-colors"
                        >
                          {busyAction === `deliver-${order.id}`
                            ? 'Confirming…'
                            : 'Confirm Delivery Received'}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        )}

        {androidTab === 'vans' && (
          <div className="p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Live Supply Van Deliveries</h3>
            {activeDeliveries.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center">
                <Truck className="w-7 h-7 text-slate-400 mx-auto mb-2" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-800">No vans currently en route</p>
                <p className="text-xs text-slate-500 mt-1">
                  Once a wholesaler assigns a supply van to your order, live delivery details appear here.
                </p>
              </div>
            ) : (
              activeDeliveries.map((order) => {
                const van = state.vans.find((v) => v.id === order.vanId);
                const wholesaler = state.wholesalers.find((w) => w.id === order.wholesalerId);
                return (
                  <div key={order.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-mono text-sm font-bold text-slate-900">
                          {van?.plateNumber ?? 'Supply Van'}
                        </p>
                        <p className="text-xs text-slate-500">
                          Driver {van?.driverName} · From {wholesaler?.name}
                        </p>
                      </div>
                      <span className="text-xs font-mono font-semibold text-teal-700">
                        ETA {van?.etaMinutes ?? 15} min
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full w-2/3 bg-teal-600 rounded-full" />
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>Order {order.id}</span>
                      <span className="font-mono tabular-nums">
                        {order.items.reduce((s, i) => s + i.quantity, 0)} cases
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={busyAction === `deliver-${order.id}`}
                      onClick={() => onConfirmDelivery(region.id, order.id)}
                      className="w-full min-h-[44px] px-4 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors"
                    >
                      Confirm Delivery Received
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Contextual Checkout Banner (only when catalog tab has items in cart) */}
      {androidTab === 'catalog' && totalCartCases > 0 && !cartSheetOpen && (
        <div className="absolute bottom-16 left-3 right-3 z-20">
          <button
            type="button"
            onClick={() => setCartSheetOpen(true)}
            className="w-full min-h-[48px] px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl shadow-lg flex items-center justify-between text-sm font-semibold transition-colors"
          >
            <span>Review Order ({totalCartCases} cases)</span>
            <span className="font-mono tabular-nums">${totalCartPrice.toLocaleString()}</span>
          </button>
        </div>
      )}

      {/* Material 3 Android Bottom Navigation Bar (56px compact -> keeps sticky chrome <= 15% of mobile viewport) */}
      <nav
        aria-label="Android app navigation"
        className="h-14 bg-white border-t border-slate-200 grid grid-cols-3 shrink-0 z-10"
      >
        <button
          type="button"
          onClick={() => setAndroidTab('catalog')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            androidTab === 'catalog' ? 'text-teal-700 font-semibold' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Store className="w-5 h-5" aria-hidden="true" />
          <span>Catalog</span>
        </button>
        <button
          type="button"
          onClick={() => setAndroidTab('orders')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            androidTab === 'orders' ? 'text-teal-700 font-semibold' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <ClipboardList className="w-5 h-5" aria-hidden="true" />
          <span>Orders ({shopOrders.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setAndroidTab('vans')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            androidTab === 'vans' ? 'text-teal-700 font-semibold' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Truck className="w-5 h-5" aria-hidden="true" />
          <span>Vans ({activeDeliveries.length})</span>
        </button>
      </nav>

      {/* Bottom Sheet Cart Drawer */}
      {cartSheetOpen && (
        <div className="absolute inset-0 z-30 bg-slate-900/50 backdrop-blur-[1px] flex items-end">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Review grocery order cart"
            className="w-full max-h-[82%] bg-white rounded-t-3xl flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="pt-2.5 pb-1 flex justify-center">
              <div className="w-10 h-1 bg-slate-300 rounded-full" aria-hidden="true" />
            </div>
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Order Summary</h3>
                <p className="text-xs text-slate-500">
                  {activeShop?.name} · Regional Server {region.code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartSheetOpen(false)}
                aria-label="Close order cart"
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cartItems.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">
                  Your cart is empty. Add wholesale cases from the catalog.
                </p>
              ) : (
                <>
                  <ul className="divide-y divide-slate-100">
                    {cartItems.map(({ product, quantity }) => (
                      <li key={product.sku} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">{product.name}</p>
                          <p className="text-xs text-slate-500 font-mono">
                            {quantity} × ${product.wholesalePrice.toFixed(2)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(product.sku, -1)}
                            aria-label={`Remove one ${product.name}`}
                            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700"
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <span className="w-6 text-center text-xs font-mono font-semibold">{quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(product.sku, 1)}
                            aria-label={`Add one ${product.name}`}
                            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div>
                    <label htmlFor="android-order-notes" className="block text-xs font-medium text-slate-700 mb-1">
                      Delivery Instructions (optional)
                    </label>
                    <input
                      id="android-order-notes"
                      type="text"
                      placeholder="e.g. Back alley loading gate before 4 PM"
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      className="w-full h-11 px-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Total ({totalCartCases} cases)</span>
                <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                  ${totalCartPrice.toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                disabled={cartItems.length === 0 || busyAction === 'place-order'}
                onClick={handleSubmitOrder}
                className="w-full min-h-[48px] px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-xl transition-colors"
              >
                {busyAction === 'place-order' ? 'Sending to Regional Server…' : 'Place Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // Full-Screen Android Mode (for mobile users or desktop preview toggle)
  if (fullScreenAndroid) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col">
        <div className="hidden md:flex items-center justify-between px-6 py-2.5 bg-slate-900 text-white text-xs">
          <span>Meridian Shop · Standalone Android App View</span>
          <button
            type="button"
            onClick={() => onToggleFullScreen(false)}
            className="inline-flex items-center gap-1.5 text-teal-300 hover:text-white font-medium"
          >
            <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            Return to Operations Console
          </button>
        </div>
        {androidAppSurface}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left/Center: Live Interactive Android Device */}
      <div className="lg:col-span-6 xl:col-span-5 flex justify-center">
        {androidAppSurface}
      </div>

      {/* Right: Android Companion Info & Live Order Pipeline */}
      <div className="lg:col-span-6 xl:col-span-7 space-y-5">
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-mono text-teal-700 font-medium">Android Client · PWA Installable</p>
              <h2 className="text-lg font-semibold text-slate-900 mt-1">
                Shop Owner Android Ordering App
              </h2>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                Local grocery shop owners place daily replenishment orders directly from their Android phone. Every order submitted on the left posts live to the{' '}
                <span className="font-medium text-slate-900">{region.name}</span> server, which routes it to a regional wholesaler for supply van delivery.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggleFullScreen(true)}
              className="h-9 px-3.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              Full-Screen Android Mode
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5 pt-5 border-t border-slate-100 text-xs">
            <div>
              <p className="text-slate-500">Active Shop Session</p>
              <p className="font-semibold text-slate-900 mt-1">{activeShop?.name}</p>
              <p className="text-slate-600 mt-0.5">
                {activeShop?.ownerName} · {activeShop?.androidDeviceId}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Connected Regional Endpoint</p>
              <p className="font-mono text-slate-900 mt-1 break-all">
                POST /api/regions/{region.id}/shop-orders
              </p>
              <p className="text-slate-600 mt-0.5">
                Routing mode: {region.autoRouteOrders ? 'Automatic wholesaler assignment' : 'Manual assignment'}
              </p>
            </div>
          </div>
        </section>

        {/* Live Request Payload Preview */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Live Android-to-Regional Payload</h3>
            <span className="text-xs font-mono text-slate-500">{totalCartCases} cases staged</span>
          </div>
          <pre className="p-4 bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto leading-relaxed">
            {JSON.stringify(
              {
                shopId: activeShop?.id ?? null,
                regionServer: region.code,
                items: cartItems.map((c) => ({ sku: c.product.sku, quantity: c.quantity })),
                estimatedTotalUsd: totalCartPrice,
              },
              null,
              2
            )}
          </pre>
        </section>

        {/* Next Step Shortcut to Wholesalers */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Smartphone className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Install on Android Devices</h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Includes a configured Android Web App Manifest (<span className="font-mono">manifest.webmanifest</span>) — open in Chrome on Android and tap &ldquo;Add to Home Screen&rdquo; to launch straight into Meridian Shop.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenWholesalerView}
            className="h-9 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap shrink-0"
          >
            Process Orders in Wholesaler View
          </button>
        </section>
      </div>
    </div>
  );
}
