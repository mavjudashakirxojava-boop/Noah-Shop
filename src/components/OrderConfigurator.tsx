import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Link2, ShieldCheck, ShoppingBag } from 'lucide-react';
import {
  CONFIGURATOR_TIERS,
  ConfiguratorTier,
  ONBOARDING_ADDONS,
  PACING_MODES,
  PacingMode,
  estimateDeliveryDuration,
  getVolumeDiscountRate,
  parseDiscordInvite,
} from '../data/catalog';

interface OrderConfiguratorProps {
  selectedTierId: ConfiguratorTier['id'];
  onSelectTierId: (tierId: ConfiguratorTier['id']) => void;
  inviteUrl: string;
  onChangeInviteUrl: (value: string) => void;
  onAddConfiguredOrder: (payload: {
    tier: ConfiguratorTier;
    quantity: number;
    inviteCode: string;
    pacing: PacingMode;
    addonIds: string[];
    totalUsd: number;
  }) => void;
}

export function OrderConfigurator({
  selectedTierId,
  onSelectTierId,
  inviteUrl,
  onChangeInviteUrl,
  onAddConfiguredOrder,
}: OrderConfiguratorProps) {
  const tier =
    CONFIGURATOR_TIERS.find((t) => t.id === selectedTierId) ?? CONFIGURATOR_TIERS[0];

  const [quantity, setQuantity] = useState<number>(250);
  const [pacing, setPacing] = useState<PacingMode>('drip');
  const [selectedAddons, setSelectedAddons] = useState<string[]>(['rules-accept']);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // Sync valid quantity boundaries when tier changes
  useEffect(() => {
    setQuantity((prev) => {
      if (tier.id === 'boosts') {
        return prev >= tier.minQty && prev <= tier.maxQty ? prev : 14;
      }
      if (prev < tier.minQty || prev > tier.maxQty) {
        return 250;
      }
      return Math.round(prev / tier.stepQty) * tier.stepQty;
    });
  }, [tier]);

  const inviteCheck = parseDiscordInvite(inviteUrl);
  const pacingInfo = PACING_MODES.find((p) => p.id === pacing) ?? PACING_MODES[0];

  const basePrice = (quantity / 100) * tier.pricePer100;
  const discountRate = getVolumeDiscountRate(tier.id, quantity);
  const discountedBase = basePrice * (1 - discountRate);
  const pacedBase = discountedBase * pacingInfo.multiplier;

  const activeAddons = ONBOARDING_ADDONS.filter((addon) =>
    selectedAddons.includes(addon.id)
  );
  const addonsTotal = activeAddons.reduce((sum, a) => sum + a.flatFee, 0);
  const finalTotal = Number((pacedBase + addonsTotal).toFixed(2));
  const durationLabel = estimateDeliveryDuration(tier.id, quantity, pacing);

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    if (!inviteCheck.valid) return;

    onAddConfiguredOrder({
      tier,
      quantity,
      inviteCode: inviteCheck.code,
      pacing,
      addonIds: selectedAddons,
      totalUsd: finalTotal,
    });
    setSubmitAttempted(false);
  };

  return (
    <section id="configurator" className="border-b border-[var(--line)] bg-[var(--bg)] py-16">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl text-balance">
            Custom Join Order Configurator
          </h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Validate your permanent Discord invite, dial in exact member volume with automatic bulk
            discounts, and select delivery pacing.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start"
        >
          {/* Left 7 columns: Controls */}
          <div className="space-y-8 rounded-xl border border-[var(--line)] bg-[var(--panel)] p-6 lg:col-span-7">
            {/* 1. Discord Invite Link */}
            <div>
              <label
                htmlFor="discord-invite-input"
                className="block text-sm font-semibold text-[var(--text)]"
              >
                1. Target Discord Server Invite
              </label>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Use a permanent invite URL (e.g. <span className="font-mono-tabular">discord.gg/yourserver</span>).
              </p>

              <div className="relative mt-3">
                <Link2
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
                  aria-hidden="true"
                />
                <input
                  id="discord-invite-input"
                  type="text"
                  value={inviteUrl}
                  onChange={(e) => onChangeInviteUrl(e.target.value)}
                  placeholder="https://discord.gg/yourserver"
                  aria-describedby="invite-validation-msg"
                  className={`min-h-[44px] w-full rounded-lg border bg-[var(--bg)] pl-10 pr-4 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--acc)] ${
                    submitAttempted && !inviteCheck.valid
                      ? 'border-[#f85149]'
                      : inviteCheck.valid
                        ? 'border-[var(--green)]/70'
                        : 'border-[var(--line)]'
                  }`}
                />
              </div>

              <div
                id="invite-validation-msg"
                className="mt-2 flex items-center gap-2 text-xs"
              >
                {inviteCheck.valid ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--green)]" aria-hidden="true" />
                    <span className="text-[var(--green)] font-medium">{inviteCheck.message}</span>
                  </>
                ) : submitAttempted || inviteUrl.trim().length > 0 ? (
                  <>
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[var(--gold)]" aria-hidden="true" />
                    <span className="text-[var(--gold)]">{inviteCheck.message}</span>
                  </>
                ) : (
                  <span className="text-[var(--muted)]">
                    No server login or admin bot permissions required.
                  </span>
                )}
              </div>
            </div>

            {/* 2. Tier Selection */}
            <div className="border-t border-[var(--line)] pt-6">
              <span className="block text-sm font-semibold text-[var(--text)]">
                2. Member or Boost Tier
              </span>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {CONFIGURATOR_TIERS.map((item) => {
                  const selected = item.id === tier.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTierId(item.id)}
                      className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--acc)] ${
                        selected
                          ? 'border-[var(--acc)] bg-[var(--acc)]/12'
                          : 'border-[var(--line)] bg-[var(--bg)] hover:border-[#34405a]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--text)]">
                          {item.label}
                        </span>
                        <span className="font-mono-tabular text-xs font-medium text-[var(--cyan)]">
                          {item.id === 'boosts'
                            ? `$${(item.pricePer100 / 100).toFixed(2)}/ea`
                            : `$${item.pricePer100.toFixed(2)}/100`}
                        </span>
                      </div>
                      <span className="mt-1 text-xs text-[var(--muted)]">{item.shortDesc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Quantity Slider & Presets */}
            <div className="border-t border-[var(--line)] pt-6">
              <div className="flex items-baseline justify-between gap-4">
                <label
                  htmlFor="quantity-range"
                  className="text-sm font-semibold text-[var(--text)]"
                >
                  3. Quantity ({tier.unitName})
                </label>
                <div className="flex items-center gap-2">
                  {discountRate > 0 && (
                    <span className="text-xs font-medium text-[var(--green)]">
                      {Math.round(discountRate * 100)}% bulk discount applied
                    </span>
                  )}
                  <span className="font-mono-tabular text-lg font-bold text-[var(--text)]">
                    {quantity.toLocaleString()} {tier.unitName}
                  </span>
                </div>
              </div>

              <input
                id="quantity-range"
                type="range"
                min={tier.minQty}
                max={tier.maxQty}
                step={tier.stepQty}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-lg bg-[var(--line)] accent-[var(--acc)]"
              />

              <div className="mt-3 flex flex-wrap gap-2">
                {tier.presets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQuantity(preset)}
                    className={`min-h-[36px] rounded-md border px-3 py-1.5 font-mono-tabular text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--acc)] ${
                      quantity === preset
                        ? 'border-[var(--acc)] bg-[var(--acc)] text-white'
                        : 'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {preset.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Delivery Pacing */}
            <div className="border-t border-[var(--line)] pt-6">
              <span className="block text-sm font-semibold text-[var(--text)]">
                4. Delivery Speed &amp; Pacing
              </span>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {PACING_MODES.map((mode) => {
                  const active = pacing === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setPacing(mode.id)}
                      className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--acc)] ${
                        active
                          ? 'border-[var(--acc)] bg-[var(--acc)]/12'
                          : 'border-[var(--line)] bg-[var(--bg)] hover:border-[#34405a]'
                      }`}
                    >
                      <span className="text-sm font-semibold text-[var(--text)]">{mode.label}</span>
                      <span className="mt-0.5 font-mono-tabular text-xs text-[var(--cyan)]">
                        {mode.rateLabel}
                      </span>
                      <span className="mt-1.5 text-xs leading-snug text-[var(--muted)]">
                        {mode.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. Onboarding Options */}
            <div className="border-t border-[var(--line)] pt-6">
              <span className="block text-sm font-semibold text-[var(--text)]">
                5. Onboarding &amp; Retention Options
              </span>
              <div className="mt-3 space-y-2.5">
                {ONBOARDING_ADDONS.map((addon) => {
                  const checked = selectedAddons.includes(addon.id);
                  return (
                    <label
                      key={addon.id}
                      className={`flex cursor-pointer items-start justify-between gap-4 rounded-lg border p-3.5 transition-colors duration-150 ${
                        checked
                          ? 'border-[var(--acc)] bg-[var(--acc)]/10'
                          : 'border-[var(--line)] bg-[var(--bg)] hover:border-[#34405a]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAddon(addon.id)}
                          className="mt-0.5 h-4 w-4 rounded border-[var(--line)] bg-[var(--bg)] accent-[var(--acc)]"
                        />
                        <div>
                          <div className="text-sm font-medium text-[var(--text)]">
                            {addon.label}
                          </div>
                          <div className="mt-0.5 text-xs text-[var(--muted)]">
                            {addon.description}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-tabular text-xs font-semibold text-[var(--text)] whitespace-nowrap shrink-0">
                        +${addon.flatFee.toFixed(2)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 5 columns: Sticky Summary */}
          <aside className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-6 lg:sticky lg:top-24 lg:col-span-5">
            <h3 className="font-display text-lg font-bold text-[var(--text)]">
              Order Summary
            </h3>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Real-time estimate before adding to your order bag.
            </p>

            <dl className="mt-5 space-y-3 border-t border-[var(--line)] pt-5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[var(--muted)]">Server Invite</dt>
                <dd className="font-mono-tabular text-xs font-medium text-[var(--text)] truncate max-w-[200px]">
                  {inviteCheck.valid ? `discord.gg/${inviteCheck.code}` : 'Pending input'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[var(--muted)]">Selected Tier</dt>
                <dd className="font-medium text-[var(--text)]">{tier.label}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[var(--muted)]">Quantity</dt>
                <dd className="font-mono-tabular font-medium text-[var(--text)]">
                  {quantity.toLocaleString()} {tier.unitName}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[var(--muted)]">Delivery Pacing</dt>
                <dd className="font-medium text-[var(--text)]">
                  {pacingInfo.label} ({durationLabel})
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[var(--muted)]">Base Subtotal</dt>
                <dd className="font-mono-tabular text-[var(--text)]">${basePrice.toFixed(2)}</dd>
              </div>

              {discountRate > 0 && (
                <div className="flex items-center justify-between gap-4 text-[var(--green)]">
                  <dt>Volume Savings ({Math.round(discountRate * 100)}%)</dt>
                  <dd className="font-mono-tabular">
                    -${(basePrice - discountedBase).toFixed(2)}
                  </dd>
                </div>
              )}

              {pacingInfo.multiplier > 1 && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[var(--muted)]">Pacing Adjustment</dt>
                  <dd className="font-mono-tabular text-[var(--text)]">
                    +${(pacedBase - discountedBase).toFixed(2)}
                  </dd>
                </div>
              )}

              {activeAddons.map((addon) => (
                <div key={addon.id} className="flex items-center justify-between gap-4">
                  <dt className="text-[var(--muted)]">{addon.label}</dt>
                  <dd className="font-mono-tabular text-[var(--text)]">
                    +${addon.flatFee.toFixed(2)}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 flex items-baseline justify-between border-t border-[var(--line)] pt-5">
              <span className="text-sm font-medium text-[var(--muted)]">Estimated Total</span>
              <span className="font-mono-tabular text-3xl font-bold text-[var(--text)]">
                ${finalTotal.toFixed(2)}
              </span>
            </div>

            <button
              type="submit"
              className="mt-6 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--acc)] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[var(--acc-hover)] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cyan)]"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Add Configured Order to Bag</span>
            </button>

            <div className="mt-4 flex items-start gap-2.5 text-xs text-[var(--muted)]">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--green)]"
                aria-hidden="true"
              />
              <span>
                Backed by {selectedAddons.includes('priority-refill') ? '60-day' : '30-day'}{' '}
                automatic drop replacement and queue monitoring.
              </span>
            </div>
          </aside>
        </form>
      </div>
    </section>
  );
}
