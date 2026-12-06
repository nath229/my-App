import { useState } from 'react';
import type { GroceryShop, RegionServer, ShopOrder, SupplyVan, WarehouseOrder, Wholesaler } from '../core/types';

interface RegionalNetworkMapProps {
  region: RegionServer;
  wholesalers: Wholesaler[];
  shops: GroceryShop[];
  vans: SupplyVan[];
  shopOrders: ShopOrder[];
  warehouseOrders: WarehouseOrder[];
}

export function RegionalNetworkMap({
  region,
  wholesalers,
  shops,
  vans,
  shopOrders,
  warehouseOrders,
}: RegionalNetworkMapProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string>(region.id);

  const warehousePos = { x: 13, y: 50 };
  const activeDeliveries = shopOrders.filter((o) => o.status === 'out_for_delivery');
  const pendingWarehouseRestocks = warehouseOrders.filter((wo) => wo.status === 'pending');

  const warehouseUnits = Object.values(region.warehouseStock).reduce((s, n) => s + n, 0);

  const selectedWholesaler = wholesalers.find((w) => w.id === selectedNodeId);
  const selectedShop = shops.find((s) => s.id === selectedNodeId);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Regional Distribution Topology
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {region.warehouseName} · {wholesalers.length} wholesalers · {shops.length} grocery shops
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-4 h-0.5 bg-teal-600" aria-hidden="true" />
            Active supply van
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-4 border-t border-dashed border-amber-600" aria-hidden="true" />
            Pending warehouse restock
          </span>
        </div>
      </div>

      <div className="p-4 bg-slate-50/70">
        <svg
          viewBox="0 0 800 340"
          className="w-full h-auto max-h-[340px] block"
          role="img"
          aria-label={`Supply chain topology map for ${region.name}`}
        >
          <defs>
            <pattern id="grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E2E8F0" strokeWidth="0.75" />
            </pattern>
          </defs>
          <rect width="800" height="340" rx="8" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
          <rect width="800" height="340" rx="8" fill="url(#grid-pattern)" opacity="0.65" />

          {/* Tier Column Labels */}
          <text x="104" y="26" textAnchor="middle" fill="#64748B" fontSize="11" fontWeight="600">
            Regional Warehouse
          </text>
          <text x="368" y="26" textAnchor="middle" fill="#64748B" fontSize="11" fontWeight="600">
            Wholesaler Depots
          </text>
          <text x="660" y="26" textAnchor="middle" fill="#64748B" fontSize="11" fontWeight="600">
            Local Grocery Shops
          </text>

          {/* Warehouse -> Wholesaler Lanes */}
          {wholesalers.map((w) => {
            const x1 = warehousePos.x * 8;
            const y1 = warehousePos.y * 3.4;
            const x2 = w.mapPos.x * 8;
            const y2 = w.mapPos.y * 3.4;
            const hasPendingRestock = pendingWarehouseRestocks.some((wo) => wo.wholesalerId === w.id);
            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;
            return (
              <g key={`lane-wh-${w.id}`}>
                <path
                  d={`M ${x1 + 48} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2 - 56} ${y2}`}
                  fill="none"
                  stroke={hasPendingRestock ? '#D97706' : '#CBD5E1'}
                  strokeWidth={hasPendingRestock ? 2.25 : 1.5}
                  strokeDasharray={hasPendingRestock ? '6 4' : 'none'}
                />
                {hasPendingRestock && (
                  <g transform={`translate(${midX}, ${midY - 8})`}>
                    <rect x="-46" y="-10" width="92" height="20" rx="4" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1" />
                    <text x="0" y="4" textAnchor="middle" fill="#92400E" fontSize="10" fontWeight="600">
                      Restock queued
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Wholesaler -> Shop Delivery Corridors */}
          {shops.map((shop) => {
            const activeOrder = activeDeliveries.find((o) => o.shopId === shop.id);
            const fallbackWholesaler = wholesalers[0];
            const wholesaler = activeOrder
              ? wholesalers.find((w) => w.id === activeOrder.wholesalerId) ?? fallbackWholesaler
              : fallbackWholesaler;
            if (!wholesaler) return null;

            const x1 = wholesaler.mapPos.x * 8;
            const y1 = wholesaler.mapPos.y * 3.4;
            const x2 = shop.mapPos.x * 8;
            const y2 = shop.mapPos.y * 3.4;
            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;
            const van = activeOrder?.vanId ? vans.find((v) => v.id === activeOrder.vanId) : null;

            return (
              <g key={`lane-shop-${shop.id}`}>
                <path
                  d={`M ${x1 + 56} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2 - 64} ${y2}`}
                  fill="none"
                  stroke={activeOrder ? '#0F766E' : '#E2E8F0'}
                  strokeWidth={activeOrder ? 2.5 : 1.25}
                />
                {activeOrder && van && (
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect x="-54" y="-13" width="108" height="26" rx="6" fill="#0F766E" />
                    <text x="0" y="-1" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="600">
                      Van {van.plateNumber}
                    </text>
                    <text x="0" y="10" textAnchor="middle" fill="#CCFBF1" fontSize="9">
                      ETA {van.etaMinutes ?? 15} min
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Regional Warehouse Node */}
          <g
            transform={`translate(${warehousePos.x * 8}, ${warehousePos.y * 3.4})`}
            onClick={() => setSelectedNodeId(region.id)}
            className="cursor-pointer"
          >
            <rect
              x="-72"
              y="-34"
              width="144"
              height="68"
              rx="10"
              fill={selectedNodeId === region.id ? '#0F172A' : '#FFFFFF'}
              stroke={selectedNodeId === region.id ? '#0F172A' : '#94A3B8'}
              strokeWidth="1.5"
            />
            <text
              x="0"
              y="-10"
              textAnchor="middle"
              fill={selectedNodeId === region.id ? '#94A3B8' : '#64748B'}
              fontSize="10"
              fontWeight="500"
            >
              {region.code} Warehouse
            </text>
            <text
              x="0"
              y="7"
              textAnchor="middle"
              fill={selectedNodeId === region.id ? '#FFFFFF' : '#0F172A'}
              fontSize="12"
              fontWeight="600"
            >
              {region.hubCity} Bulk
            </text>
            <text
              x="0"
              y="22"
              textAnchor="middle"
              fill={selectedNodeId === region.id ? '#5EEAD4' : '#0F766E'}
              fontSize="10"
              fontWeight="600"
            >
              {warehouseUnits.toLocaleString()} units
            </text>
          </g>

          {/* Wholesaler Depot Nodes */}
          {wholesalers.map((w) => {
            const x = w.mapPos.x * 8;
            const y = w.mapPos.y * 3.4;
            const depotUnits = Object.values(w.depotStock).reduce((s, n) => s + n, 0);
            const activeVans = vans.filter((v) => v.wholesalerId === w.id && v.status === 'on_route').length;
            const totalWhVans = vans.filter((v) => v.wholesalerId === w.id).length;
            const isSelected = selectedNodeId === w.id;

            return (
              <g
                key={w.id}
                transform={`translate(${x}, ${y})`}
                onClick={() => setSelectedNodeId(w.id)}
                className="cursor-pointer"
              >
                <rect
                  x="-88"
                  y="-32"
                  width="176"
                  height="64"
                  rx="10"
                  fill={isSelected ? '#0F766E' : '#FFFFFF'}
                  stroke={isSelected ? '#0F766E' : '#CBD5E1'}
                  strokeWidth="1.5"
                />
                <text
                  x="0"
                  y="-10"
                  textAnchor="middle"
                  fill={isSelected ? '#FFFFFF' : '#0F172A'}
                  fontSize="11"
                  fontWeight="600"
                >
                  {w.name.length > 26 ? `${w.name.slice(0, 24)}…` : w.name}
                </text>
                <text
                  x="0"
                  y="7"
                  textAnchor="middle"
                  fill={isSelected ? '#CCFBF1' : '#475569'}
                  fontSize="10"
                >
                  Stock: {depotUnits} cases
                </text>
                <text
                  x="0"
                  y="21"
                  textAnchor="middle"
                  fill={isSelected ? '#F0FDFA' : '#0F766E'}
                  fontSize="10"
                  fontWeight="500"
                >
                  Vans: {activeVans}/{totalWhVans} on route
                </text>
              </g>
            );
          })}

          {/* Local Grocery Shop Nodes */}
          {shops.map((shop) => {
            const x = shop.mapPos.x * 8;
            const y = shop.mapPos.y * 3.4;
            const openOrders = shopOrders.filter((o) => o.shopId === shop.id && o.status !== 'delivered').length;
            const isSelected = selectedNodeId === shop.id;

            return (
              <g
                key={shop.id}
                transform={`translate(${x}, ${y})`}
                onClick={() => setSelectedNodeId(shop.id)}
                className="cursor-pointer"
              >
                <rect
                  x="-88"
                  y="-26"
                  width="176"
                  height="52"
                  rx="9"
                  fill={isSelected ? '#0F172A' : '#FFFFFF'}
                  stroke={openOrders > 0 ? '#0F766E' : '#CBD5E1'}
                  strokeWidth={isSelected || openOrders > 0 ? 1.75 : 1.25}
                />
                <text
                  x="0"
                  y="-5"
                  textAnchor="middle"
                  fill={isSelected ? '#FFFFFF' : '#0F172A'}
                  fontSize="11"
                  fontWeight="600"
                >
                  {shop.name.length > 26 ? `${shop.name.slice(0, 24)}…` : shop.name}
                </text>
                <text
                  x="0"
                  y="12"
                  textAnchor="middle"
                  fill={isSelected ? '#CBD5E1' : '#64748B'}
                  fontSize="10"
                >
                  {openOrders > 0 ? `${openOrders} active order${openOrders > 1 ? 's' : ''}` : shop.neighborhood}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Inspection Bar */}
      <div className="px-5 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 text-xs">
        {selectedWholesaler ? (
          <>
            <div className="text-slate-700">
              <span className="font-semibold text-slate-900">{selectedWholesaler.name}</span>
              <span className="mx-2 text-slate-300">·</span>
              <span>Manager: {selectedWholesaler.managerName}</span>
              <span className="mx-2 text-slate-300">·</span>
              <span>{selectedWholesaler.depotZone}</span>
            </div>
            <div className="font-mono tabular-nums text-slate-600">
              Depot stock: {Object.values(selectedWholesaler.depotStock).reduce((s, n) => s + n, 0)} cases
            </div>
          </>
        ) : selectedShop ? (
          <>
            <div className="text-slate-700">
              <span className="font-semibold text-slate-900">{selectedShop.name}</span>
              <span className="mx-2 text-slate-300">·</span>
              <span>Owner: {selectedShop.ownerName}</span>
              <span className="mx-2 text-slate-300">·</span>
              <span>{selectedShop.androidDeviceId}</span>
            </div>
            <div className="font-mono tabular-nums text-teal-700 font-medium">
              {shopOrders.filter((o) => o.shopId === selectedShop.id).length} total app orders
            </div>
          </>
        ) : (
          <>
            <div className="text-slate-700">
              <span className="font-semibold text-slate-900">{region.warehouseName}</span>
              <span className="mx-2 text-slate-300">·</span>
              <span>Server {region.code}</span>
              <span className="mx-2 text-slate-300">·</span>
              <span>{pendingWarehouseRestocks.length} pending wholesaler restock orders</span>
            </div>
            <div className="font-mono tabular-nums text-slate-700 font-medium">
              {warehouseUnits.toLocaleString()} total bulk units stored
            </div>
          </>
        )}
      </div>
    </div>
  );
}
