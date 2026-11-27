import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Minus,
  Plus,
  Receipt,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { CartItem, OrderReceipt, parseDiscordInvite } from '../data/catalog';

interface OrderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  defaultInviteUrl: string;
  onUpdateItemCount: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearBag: () => void;
  recentOrders: OrderReceipt[];
  onOrderConfirmed: (receipt: OrderReceipt) => void;
}

const PAYMENT_METHODS = [
  { id: 'card', label: 'Card' },
  { id: 'crypto', label: 'USDC / Crypto' },
  { id: 'balance', label: 'Store Credit' },
];

export function OrderDrawer({
  isOpen,
  onClose,
  items,
  defaultInviteUrl,
  onUpdateItemCount,
  onRemoveItem,
  onClearBag,
  recentOrders,
  onOrderConfirmed,
}: OrderDrawerProps) {
  const [view, setView] = useState<'bag' | 'receipts'>('bag');
  const [contact, setContact] = useState('');
  const [checkoutInvite, setCheckoutInvite] = useState(defaultInviteUrl);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (defaultInviteUrl && !checkoutInvite) {
      setCheckoutInvite(defaultInviteUrl);
    }
  }, [defaultInviteUrl, checkoutInvite]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const needsBagInvite = items.some((item) => !item.inviteCode);
  const parsedBagInvite = parseDiscordInvite(checkoutInvite);

  const subtotal = items.reduce((sum, item) => sum + item.lineTotalUsd * item.count, 0);
  const discount = appliedPromo === 'NOAH10' ? Number((subtotal * 0.1).toFixed(2)) : 0;
  const total = Math.max(0, Number((subtotal - discount).toFixed(2)));

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoError('Enter a promo code (try NOAH10).');
      return;
    }
    if (code === 'NOAH10') {
      setAppliedPromo('NOAH10');
      setPromoError('');
    } else {
      setAppliedPromo(null);
      setPromoError('Code not recognized. Try NOAH10 for 10% off.');
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (items.length === 0) {
      setFormError('Your order bag is empty.');
      return;
    }

    if (needsBagInvite && !parsedBagInvite.valid) {
      setFormError('Provide a valid Discord invite link for your package items.');
      return;
    }

    const trimmedContact = contact.trim();
    if (trimmedContact.length < 3) {
      setFormError('Enter a receipt email or Discord username (e.g. name@domain.com or @handle).');
      return;
    }

    const resolvedItems = items.map((item) => ({
      ...item,
      inviteCode: item.inviteCode || parsedBagInvite.code,
    }));

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contact: trimmedContact,
          paymentMethod: PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.label ?? 'Card',
          promoCode: appliedPromo,
          items: resolvedItems,
        }),
      });

      const payload = (await response.json()) as { receipt?: OrderReceipt; error?: string };
      if (!response.ok || !payload.receipt) {
        setFormError(payload.error || 'Could not confirm order. Please check your entries.');
        return;
      }

      onOrderConfirmed(payload.receipt);
      onClearBag();
      setAppliedPromo(null);
      setPromoInput('');
      setView('receipts');
    } catch {
      setFormError('Network error while submitting order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Order bag and checkout"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--line)] bg-[var(--panel)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-6 py-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView('bag')}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                view === 'bag'
                  ? 'bg-[var(--acc)] text-white'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              Order Bag ({items.reduce((acc, i) => acc + i.count, 0)})
            </button>
            <button
              type="button"
              onClick={() => setView('receipts')}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                view === 'receipts'
                  ? 'bg-[var(--acc)] text-white'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              Receipts ({recentOrders.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order drawer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] transition-colors hover:text-[var(--text)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--acc)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {view === 'receipts' ? (
            recentOrders.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                <Receipt className="h-10 w-10 text-[var(--muted)]" aria-hidden="true" />
                <p className="mt-3 font-display text-base font-semibold text-[var(--text)]">
                  No confirmed orders yet
                </p>
                <p className="mt-1 max-w-xs text-xs text-[var(--muted)]">
                  Your order confirmation receipts and queue IDs will appear here after checkout.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentOrders.map((order) => (
                  <div
                    key={order.orderId}
                    className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular text-sm font-bold text-[var(--text)]">
                        Order #{order.orderId}
                      </span>
                      <span className="text-xs text-[var(--muted)]">{order.createdAt}</span>
                    </div>

                    <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[var(--green)]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{order.status}</span>
                    </div>

                    <div className="mt-3 space-y-2 border-t border-[var(--line)] pt-3 text-xs">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between gap-2">
                          <span className="text-[var(--text)]">
                            {item.count}× {item.title}{' '}
                            <span className="font-mono-tabular text-[var(--muted)]">
                              (discord.gg/{item.inviteCode})
                            </span>
                          </span>
                          <span className="font-mono-tabular text-[var(--text)]">
                            ${(item.lineTotalUsd * item.count).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[var(--line)] pt-3 text-xs">
                      <span className="text-[var(--muted)]">
                        {order.paymentMethod} · {order.contact}
                      </span>
                      <span className="font-mono-tabular text-sm font-bold text-[var(--text)]">
                        ${order.totalUsd.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <ShoppingBag className="h-10 w-10 text-[var(--muted)]" aria-hidden="true" />
              <p className="mt-3 font-display text-base font-semibold text-[var(--text)]">
                Your order bag is empty
              </p>
              <p className="mt-1 max-w-xs text-xs text-[var(--muted)]">
                Add a standard Discord join bundle or configure a custom paced order to begin.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 min-h-[40px] rounded-lg border border-[var(--line)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold text-[var(--text)] hover:border-[#3b4764] cursor-pointer"
              >
                Browse Packages
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-[var(--cyan)]">{item.categoryLabel}</div>
                      <h4 className="mt-0.5 font-display text-sm font-semibold text-[var(--text)]">
                        {item.title}
                      </h4>
                      <div className="mt-1 text-xs text-[var(--muted)]">
                        <span className="tabular-nums">
                          {item.quantity.toLocaleString()} {item.unitLabel}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{item.pacingLabel}</span>
                      </div>
                      {item.inviteCode && (
                        <div className="mt-1 font-mono-tabular text-xs text-[var(--green)]">
                          discord.gg/{item.inviteCode}
                        </div>
                      )}
                      {item.addons.length > 0 && (
                        <div className="mt-1.5 text-xs text-[var(--muted)]">
                          Includes: {item.addons.join(', ')}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--panel)] hover:text-[#f85149] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[var(--line)] pt-3">
                    <div className="inline-flex items-center rounded-lg border border-[var(--line)] bg-[var(--panel)]">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => onUpdateItemCount(item.id, -1)}
                        className="inline-flex h-8 w-8 items-center justify-center text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-8 text-center font-mono-tabular text-xs font-semibold text-[var(--text)]">
                        {item.count}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => onUpdateItemCount(item.id, 1)}
                        className="inline-flex h-8 w-8 items-center justify-center text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <span className="font-mono-tabular text-sm font-bold text-[var(--text)]">
                      ${(item.lineTotalUsd * item.count).toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {view === 'bag' && items.length > 0 && (
          <form
            onSubmit={handleCheckout}
            noValidate
            className="border-t border-[var(--line)] bg-[var(--bg)] px-6 py-5 space-y-4"
          >
            {needsBagInvite && (
              <div>
                <label
                  htmlFor="drawer-invite-input"
                  className="block text-xs font-semibold text-[var(--text)]"
                >
                  Discord Invite Link (for standard bundles)
                </label>
                <input
                  id="drawer-invite-input"
                  type="text"
                  value={checkoutInvite}
                  onChange={(e) => setCheckoutInvite(e.target.value)}
                  placeholder="https://discord.gg/yourserver"
                  className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[var(--line)] bg-[var(--panel)] px-3 text-xs text-[var(--text)] placeholder:text-[var(--muted)]/60 focus-visible:outline-2 focus-visible:outline-[var(--acc)]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="drawer-contact-input"
                className="block text-xs font-semibold text-[var(--text)]"
              >
                Receipt Email or Discord Handle
              </label>
              <input
                id="drawer-contact-input"
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="you@domain.com or @username"
                className="mt-1.5 min-h-[40px] w-full rounded-lg border border-[var(--line)] bg-[var(--panel)] px-3 text-xs text-[var(--text)] placeholder:text-[var(--muted)]/60 focus-visible:outline-2 focus-visible:outline-[var(--acc)]"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-[var(--text)]">
                Payment Method
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {PAYMENT_METHODS.map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id)}
                    className={`min-h-[36px] rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      paymentMethod === method.id
                        ? 'border-[var(--acc)] bg-[var(--acc)]/15 text-[var(--text)]'
                        : 'border-[var(--line)] bg-[var(--panel)] text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {method.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (e.g. NOAH10)"
                  aria-label="Promo code"
                  className="min-h-[38px] flex-1 rounded-lg border border-[var(--line)] bg-[var(--panel)] px-3 text-xs text-[var(--text)] placeholder:text-[var(--muted)]/60 focus-visible:outline-2 focus-visible:outline-[var(--acc)]"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="min-h-[38px] rounded-lg border border-[var(--line)] bg-[var(--panel)] px-3.5 text-xs font-semibold text-[var(--text)] hover:border-[#3b4764] cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {appliedPromo && (
                <p className="mt-1.5 text-xs text-[var(--green)]">
                  Code {appliedPromo} active (-10% applied).
                </p>
              )}
              {promoError && <p className="mt-1.5 text-xs text-[var(--gold)]">{promoError}</p>}
            </div>

            {formError && (
              <div className="flex items-start gap-2 rounded-lg border border-[#f85149]/50 bg-[#f85149]/10 p-2.5 text-xs text-[#ff7b72]">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1.5 border-t border-[var(--line)] pt-3 text-xs">
              <div className="flex justify-between text-[var(--muted)]">
                <span>Subtotal</span>
                <span className="font-mono-tabular text-[var(--text)]">${subtotal.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[var(--green)]">
                  <span>Promo Discount</span>
                  <span className="font-mono-tabular">-${discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between pt-1 text-sm font-bold text-[var(--text)]">
                <span>Total Due</span>
                <span className="font-mono-tabular text-lg">${total.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[44px] w-full rounded-lg bg-[var(--acc)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--acc-hover)] disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cyan)]"
            >
              {isSubmitting ? 'Submitting Order...' : 'Confirm & Queue Order'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
