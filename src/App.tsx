import { useCallback, useEffect, useState } from 'react';
import { DeliveryAndFaq } from './components/DeliveryAndFaq';
import {
  DiscordJoinPortal,
  ServerConfig,
  UserQuotaState,
} from './components/DiscordJoinPortal';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { OrderConfigurator } from './components/OrderConfigurator';
import { OrderDrawer } from './components/OrderDrawer';
import { PackageCatalog } from './components/PackageCatalog';
import {
  CartItem,
  ConfiguratorTier,
  ONBOARDING_ADDONS,
  OrderReceipt,
  PACING_MODES,
  PacingMode,
  ServicePackage,
} from './data/catalog';

const STORAGE_ORDERS_KEY = 'noah_shop_orders_v1';

export default function App() {
  const [bagItems, setBagItems] = useState<CartItem[]>([]);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [selectedTierId, setSelectedTierId] = useState<ConfiguratorTier['id']>('offline');
  const [inviteUrl, setInviteUrl] = useState('');
  const [serverConfig, setServerConfig] = useState<ServerConfig | null>(null);
  // Bearer session token stays strictly in React memory (never persisted to localStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [userQuota, setUserQuota] = useState<UserQuotaState | null>(null);
  const [isRefreshingQuota, setIsRefreshingQuota] = useState(false);
  const [lastOAuthOutcome, setLastOAuthOutcome] = useState<{
    status: 'joined' | 'already_member' | 'limit_reached' | 'error';
    message: string;
  } | null>(null);

  const [recentOrders, setRecentOrders] = useState<OrderReceipt[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_ORDERS_KEY);
      return saved ? (JSON.parse(saved) as OrderReceipt[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    fetch('/api/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ServerConfig | null) => {
        if (data) setServerConfig(data);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(recentOrders));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [recentOrders]);

  const handleOAuthResult = useCallback(
    (payload: {
      sessionToken?: string;
      quota?: UserQuotaState;
      outcome: {
        status: 'joined' | 'already_member' | 'limit_reached' | 'error';
        message: string;
      };
    }) => {
      if (payload.sessionToken) setSessionToken(payload.sessionToken);
      if (payload.quota) setUserQuota(payload.quota);
      setLastOAuthOutcome(payload.outcome);
    },
    []
  );

  const handleRefreshQuota = useCallback(async () => {
    if (!sessionToken) return;
    setIsRefreshingQuota(true);
    try {
      const res = await fetch('/api/quota/me', {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { quota?: UserQuotaState };
        if (data.quota) setUserQuota(data.quota);
      }
    } finally {
      setIsRefreshingQuota(false);
    }
  }, [sessionToken]);

  const handleAddPackage = (pkg: ServicePackage) => {
    setBagItems((prev) => {
      const existing = prev.find((item) => item.id === pkg.id);
      if (existing) {
        return prev.map((item) =>
          item.id === pkg.id ? { ...item, count: item.count + 1 } : item
        );
      }
      const nextItem: CartItem = {
        id: pkg.id,
        title: pkg.title,
        categoryLabel: pkg.categoryLabel,
        inviteCode: '',
        quantity: pkg.defaultUnits,
        unitLabel: pkg.category === 'boosts' ? 'boosts' : 'members',
        pacingLabel: pkg.deliveryWindow,
        addons: [],
        unitPriceUsd: pkg.priceUsd,
        lineTotalUsd: pkg.priceUsd,
        count: 1,
      };
      return [...prev, nextItem];
    });
  };

  const handleCustomizePackage = (pkg: ServicePackage) => {
    setSelectedTierId(pkg.tierKey);
    const el = document.getElementById('configurator');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleAddConfiguredOrder = ({
    tier,
    quantity,
    inviteCode,
    pacing,
    addonIds,
    totalUsd,
  }: {
    tier: ConfiguratorTier;
    quantity: number;
    inviteCode: string;
    pacing: PacingMode;
    addonIds: string[];
    totalUsd: number;
  }) => {
    const pacingLabel = PACING_MODES.find((p) => p.id === pacing)?.label ?? 'Natural Drip';
    const addonLabels = ONBOARDING_ADDONS.filter((a) => addonIds.includes(a.id)).map(
      (a) => a.label
    );
    const customId = `custom-${tier.id}-${quantity}-${inviteCode}-${pacing}-${addonIds.join('_')}`;

    setBagItems((prev) => {
      const existing = prev.find((item) => item.id === customId);
      if (existing) {
        return prev.map((item) =>
          item.id === customId ? { ...item, count: item.count + 1 } : item
        );
      }
      const newItem: CartItem = {
        id: customId,
        title: `${tier.label} (Custom)`,
        categoryLabel: 'Custom Configuration',
        inviteCode,
        quantity,
        unitLabel: tier.unitName,
        pacingLabel,
        addons: addonLabels,
        unitPriceUsd: totalUsd,
        lineTotalUsd: totalUsd,
        count: 1,
      };
      return [...prev, newItem];
    });
    setIsBagOpen(true);
  };

  const handleUpdateItemCount = (id: string, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, count: item.count + delta } : item))
        .filter((item) => item.count > 0)
    );
  };

  const handleRemoveItem = (id: string) => {
    setBagItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleOrderConfirmed = (receipt: OrderReceipt) => {
    setRecentOrders((prev) => [receipt, ...prev].slice(0, 10));
  };

  const bagCount = bagItems.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Navbar bagCount={bagCount} onOpenBag={() => setIsBagOpen(true)} />

      <main>
        <Hero />
        <DiscordJoinPortal
          serverConfig={serverConfig}
          quota={userQuota}
          sessionToken={sessionToken}
          onAuthResult={handleOAuthResult}
          onRefreshQuota={handleRefreshQuota}
          isRefreshing={isRefreshingQuota}
          lastOutcome={lastOAuthOutcome}
        />
        <PackageCatalog
          onAddPackage={handleAddPackage}
          onCustomizePackage={handleCustomizePackage}
        />
        <OrderConfigurator
          selectedTierId={selectedTierId}
          onSelectTierId={setSelectedTierId}
          inviteUrl={inviteUrl}
          onChangeInviteUrl={setInviteUrl}
          onAddConfiguredOrder={handleAddConfiguredOrder}
        />
        <DeliveryAndFaq />
      </main>

      <Footer />

      <OrderDrawer
        isOpen={isBagOpen}
        onClose={() => setIsBagOpen(false)}
        items={bagItems}
        defaultInviteUrl={inviteUrl}
        onUpdateItemCount={handleUpdateItemCount}
        onRemoveItem={handleRemoveItem}
        onClearBag={() => setBagItems([])}
        recentOrders={recentOrders}
        onOrderConfirmed={handleOrderConfirmed}
      />
    </div>
  );
}
