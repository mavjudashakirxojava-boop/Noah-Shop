import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  RefreshCw,
  Shield,
  UserCheck,
} from 'lucide-react';

export interface ServerConfig {
  configured: boolean;
  missingKeys: string[];
  redirectUri: string;
  serverInvite: string;
  limits: {
    free: number;
    booster: number;
    vip: number;
    premium: number;
  };
}

export interface UserQuotaState {
  uid: string;
  username: string;
  tier: 'free' | 'booster' | 'vip' | 'premium';
  used: number;
  limit: number;
  remaining: number;
}

interface OAuthOutcome {
  status: 'joined' | 'already_member' | 'limit_reached' | 'error';
  message: string;
}

interface DiscordJoinPortalProps {
  serverConfig: ServerConfig | null;
  quota: UserQuotaState | null;
  sessionToken: string | null;
  onAuthResult: (payload: {
    sessionToken?: string;
    quota?: UserQuotaState;
    outcome: OAuthOutcome;
  }) => void;
  onRefreshQuota: () => Promise<void>;
  isRefreshing: boolean;
  lastOutcome: OAuthOutcome | null;
}

const TIER_DEFINITIONS: Array<{
  key: 'free' | 'booster' | 'vip' | 'premium';
  name: string;
  requirement: string;
}> = [
  { key: 'free', name: 'Free', requirement: 'Default Discord account' },
  { key: 'booster', name: 'Booster', requirement: 'Active Nitro / Server Booster' },
  { key: 'vip', name: 'VIP', requirement: 'VIP Role in Noah Shop Server' },
  { key: 'premium', name: 'Premium', requirement: 'Premium Role in Noah Shop Server' },
];

export function DiscordJoinPortal({
  serverConfig,
  quota,
  sessionToken,
  onAuthResult,
  onRefreshQuota,
  isRefreshing,
  lastOutcome,
}: DiscordJoinPortalProps) {
  const [isConnecting, setIsConnecting] = useState(false);
  const [popupBlockedUrl, setPopupBlockedUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedUri, setCopiedUri] = useState(false);

  const limits = serverConfig?.limits ?? {
    free: 50,
    booster: 150,
    vip: 250,
    premium: 450,
  };
  const serverInvite = serverConfig?.serverInvite || 'https://discord.gg/vh8swBFVhu';

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost')) {
        return;
      }
      const data = event.data as {
        type?: string;
        status?: 'joined' | 'already_member' | 'limit_reached' | 'error';
        message?: string;
        sessionToken?: string;
        quota?: UserQuotaState;
      };
      if (data?.type !== 'NOAH_OAUTH_RESULT') return;

      setIsConnecting(false);
      setPopupBlockedUrl(null);

      let outcomeMessage = data.message || '';
      if (!outcomeMessage && data.quota) {
        if (data.status === 'joined') {
          outcomeMessage = `Welcome to Noah Shop, ${data.quota.username}. Joined server (${data.quota.used}/${data.quota.limit} used).`;
        } else if (data.status === 'already_member') {
          outcomeMessage = `Welcome back, ${data.quota.username}. Already a member — no quota consumed (${data.quota.used}/${data.quota.limit}).`;
        } else if (data.status === 'limit_reached') {
          outcomeMessage = `Limit reached for ${data.quota.tier.toUpperCase()} (${data.quota.used}/${data.quota.limit} used). Upgrade your role for more joins.`;
        }
      }

      onAuthResult({
        sessionToken: data.sessionToken,
        quota: data.quota,
        outcome: {
          status: data.status || 'error',
          message: outcomeMessage || 'Discord authorization completed.',
        },
      });
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onAuthResult]);

  const handleConnectDiscord = async () => {
    setErrorMsg(null);
    setPopupBlockedUrl(null);
    setIsConnecting(true);

    try {
      const res = await fetch('/api/auth/url');
      const data = (await res.json()) as {
        url?: string;
        error?: string;
        missingKeys?: string[];
      };

      if (!res.ok || !data.url) {
        setIsConnecting(false);
        setErrorMsg(
          data.error ||
            'Discord OAuth is waiting for CLIENT_ID, CLIENT_SECRET, BOT_TOKEN, and GUILD_ID secrets.'
        );
        return;
      }

      const authWindow = window.open(
        data.url,
        'noah_discord_oauth',
        'width=540,height=720,menubar=no,toolbar=no'
      );

      if (!authWindow) {
        setIsConnecting(false);
        setPopupBlockedUrl(data.url);
      }
    } catch {
      setIsConnecting(false);
      setErrorMsg('Unable to reach server OAuth endpoint. Try again shortly.');
    }
  };

  const handleCopyRedirectUri = async () => {
    if (!serverConfig?.redirectUri) return;
    try {
      await navigator.clipboard.writeText(serverConfig.redirectUri);
      setCopiedUri(true);
      window.setTimeout(() => setCopiedUri(false), 1800);
    } catch {
      // Ignore clipboard permission failure
    }
  };

  const usedPercent = quota ? Math.min(100, Math.round((quota.used / quota.limit) * 100)) : 0;

  return (
    <section id="oauth-portal" className="border-b border-[var(--line)] bg-[var(--bg)] py-16">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left 7 cols: OAuth Action & Live Quota Status */}
          <div className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[var(--cyan)]">
                  Discord OAuth2 · identify &amp; guilds.join
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[var(--text)]">
                  Member Join Portal &amp; Quota Check
                </h2>
              </div>

              <a
                href={serverInvite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-xs font-medium text-[var(--text)] transition-colors hover:border-[#3b4764] whitespace-nowrap shrink-0"
              >
                <span>Noah Shop Server</span>
                <ExternalLink className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden="true" />
              </a>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
              Authorize once with Discord to verify your server role tier, join the Noah Shop
              community, and track your available join quota in real time.
            </p>

            {/* Authenticated Quota Readout */}
            {quota && sessionToken ? (
              <div className="mt-6 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--acc)]/20 text-[var(--acc)]">
                      <UserCheck className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[var(--text)]">
                        {quota.username}
                      </div>
                      <div className="font-mono-tabular text-xs text-[var(--muted)]">
                        ID {quota.uid} · Tier {quota.tier.toUpperCase()}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onRefreshQuota}
                    disabled={isRefreshing}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--panel)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition-colors hover:border-[#3b4764] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Refresh Quota</span>
                  </button>
                </div>

                <div className="mt-5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-[var(--muted)]">Quota Usage</span>
                    <span className="font-mono-tabular font-semibold text-[var(--text)]">
                      {quota.used} / {quota.limit} used ({quota.remaining} remaining)
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--panel)]">
                    <div
                      className="h-full rounded-full bg-[var(--acc)] transition-all duration-300"
                      style={{ width: `${usedPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : null}

            {/* OAuth Outcome / Error Banner */}
            {lastOutcome && (
              <div
                className={`mt-5 flex items-start gap-2.5 rounded-lg border p-3.5 text-xs ${
                  lastOutcome.status === 'error' || lastOutcome.status === 'limit_reached'
                    ? 'border-[var(--gold)]/50 bg-[var(--gold)]/10 text-[var(--gold)]'
                    : 'border-[var(--green)]/50 bg-[var(--green)]/10 text-[var(--green)]'
                }`}
              >
                {lastOutcome.status === 'error' || lastOutcome.status === 'limit_reached' ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{lastOutcome.message}</span>
              </div>
            )}

            {errorMsg && (
              <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#f85149]/50 bg-[#f85149]/10 p-3.5 text-xs text-[#ff7b72]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {popupBlockedUrl && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--gold)]/50 bg-[var(--gold)]/10 p-3.5 text-xs text-[var(--text)]">
                <span>Popup was blocked by your browser. Open Discord authorization directly:</span>
                <a
                  href={popupBlockedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-[var(--cyan)] underline underline-offset-4"
                >
                  <span>Authorize on Discord</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            )}

            {/* Primary Authorize Button */}
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleConnectDiscord}
                disabled={isConnecting}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--acc)] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[var(--acc-hover)] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cyan)]"
              >
                <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {isConnecting
                    ? 'Waiting for Discord...'
                    : sessionToken
                      ? 'Re-verify & Join Server'
                      : 'Authorize & Join via Discord'}
                </span>
              </button>

              <span className="text-xs text-[var(--muted)]">
                Scopes requested: <span className="font-mono-tabular">identify</span> ·{' '}
                <span className="font-mono-tabular">guilds.join</span>
              </span>
            </div>

            {/* Helpful Env Setup Status if secrets are not configured yet */}
            {serverConfig && !serverConfig.configured && (
              <div className="mt-6 rounded-lg border border-[var(--line)] bg-[var(--bg)] p-4 text-xs">
                <div className="font-semibold text-[var(--gold)]">
                  Server OAuth Setup Pending
                </div>
                <p className="mt-1 text-[var(--muted)]">
                  Add{' '}
                  <span className="font-mono-tabular text-[var(--text)]">
                    {serverConfig.missingKeys.join(', ')}
                  </span>{' '}
                  in AI Studio Settings &rarr; Secrets and register this Redirect URI in the Discord
                  Developer Portal:
                </p>
                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-md border border-[var(--line)] bg-[var(--panel)] px-3 py-2">
                  <code className="font-mono-tabular text-[11px] text-[var(--cyan)] truncate">
                    {serverConfig.redirectUri}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyRedirectUri}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text)] hover:text-[var(--cyan)] shrink-0 cursor-pointer"
                  >
                    {copiedUri ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--green)]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right 5 cols: Role-Based Tier Quotas Table */}
          <div className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-6 lg:col-span-5">
            <h3 className="font-display text-lg font-bold text-[var(--text)]">
              Role-Based Join Quotas
            </h3>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Your join limit scales automatically with your verified role in the Noah Shop Discord
              server.
            </p>

            <div className="mt-5 divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
              {TIER_DEFINITIONS.map((t) => {
                const isCurrent = quota?.tier === t.key;
                return (
                  <div
                    key={t.key}
                    className={`flex items-center justify-between gap-4 py-3.5 ${
                      isCurrent ? 'text-[var(--text)]' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
                        <span>{t.name}</span>
                        {isCurrent && (
                          <span className="text-xs font-medium text-[var(--green)]">
                            · Active Tier
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-[var(--muted)]">{t.requirement}</div>
                    </div>
                    <div className="font-mono-tabular text-base font-bold text-[var(--cyan)] whitespace-nowrap">
                      {limits[t.key]} joins
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[var(--muted)]">
              Already in the Noah Shop server? Authorizing does not consume quota (`204` check).
              New joins increment your tier counter automatically.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
