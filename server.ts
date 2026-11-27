import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const PORT = 3000;
const DISCORD_API = 'https://discord.com/api/v10';
const DB_FILE = path.resolve(process.cwd(), 'data.json');

const LIMITS = {
  free: 50,
  booster: 150,
  vip: 250,
  premium: 450,
} as const;

type TierKey = keyof typeof LIMITS;

const TIER_RANK: Record<TierKey, number> = {
  free: 0,
  booster: 1,
  vip: 2,
  premium: 3,
};

interface UserQuotaRecord {
  used: number;
  tier: TierKey;
  username?: string;
}

interface StoredOrder {
  orderId: string;
  createdAt: string;
  contact: string;
  paymentMethod: string;
  subtotalUsd: number;
  discountUsd: number;
  promoCode: string | null;
  totalUsd: number;
  status: string;
  items: Array<{
    id: string;
    title: string;
    categoryLabel: string;
    inviteCode: string;
    quantity: number;
    unitLabel: string;
    pacingLabel: string;
    addons: string[];
    unitPriceUsd: number;
    lineTotalUsd: number;
    count: number;
  }>;
}

interface DatabaseSchema {
  users: Record<string, UserQuotaRecord>;
  orders: StoredOrder[];
}

// Ephemeral fallback ensures server boots cleanly even before SESSION_SECRET is set
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

// Simple in-process mutex to serialize reads/writes to data.json
let dbQueue: Promise<unknown> = Promise.resolve();
function withDbLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = dbQueue.then(fn, fn);
  dbQueue = next.catch(() => undefined);
  return next;
}

async function loadDb(): Promise<DatabaseSchema> {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    };
  } catch {
    return { users: {}, orders: [] };
  }
}

async function saveDb(db: DatabaseSchema): Promise<void> {
  const tmpFile = `${DB_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  await fs.rename(tmpFile, DB_FILE);
}

function getEnvConfig() {
  const clientId = process.env.CLIENT_ID?.trim() || '';
  const clientSecret = process.env.CLIENT_SECRET?.trim() || '';
  const botToken = process.env.BOT_TOKEN?.trim() || '';
  const guildId = process.env.GUILD_ID?.trim() || '';
  const vipRoleId = process.env.VIP_ROLE_ID?.trim() || '0';
  const premiumRoleId = process.env.PREMIUM_ROLE_ID?.trim() || '0';
  const appUrl = (process.env.APP_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');
  const redirectUri = (process.env.REDIRECT_URI?.trim() || `${appUrl}/callback`).replace(/\/+$/, '');
  const serverInvite =
    process.env.DISCORD_SERVER_INVITE?.trim() || 'https://discord.gg/vh8swBFVhu';

  const missingKeys: string[] = [];
  if (!clientId) missingKeys.push('CLIENT_ID');
  if (!clientSecret) missingKeys.push('CLIENT_SECRET');
  if (!botToken) missingKeys.push('BOT_TOKEN');
  if (!guildId) missingKeys.push('GUILD_ID');

  return {
    clientId,
    clientSecret,
    botToken,
    guildId,
    vipRoleId,
    premiumRoleId,
    appUrl,
    redirectUri,
    serverInvite,
    configured: missingKeys.length === 0,
    missingKeys,
  };
}

function signToken(payload: Record<string, unknown>): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken<T extends Record<string, unknown>>(token: string): T | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
    if (typeof parsed.exp === 'number' && Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function getDiscordMemberTier(uid: string): Promise<TierKey> {
  const cfg = getEnvConfig();
  if (!cfg.botToken || !cfg.guildId) return 'free';

  try {
    const resp = await fetch(`${DISCORD_API}/guilds/${encodeURIComponent(cfg.guildId)}/members/${encodeURIComponent(uid)}`, {
      headers: { Authorization: `Bot ${cfg.botToken}` },
      signal: AbortSignal.timeout(10000),
    });

    if (!resp.ok) return 'free';
    const data = (await resp.json()) as { roles?: string[]; premium_type?: number };
    const roles = new Set((data.roles || []).map(String));

    if (cfg.premiumRoleId !== '0' && roles.has(cfg.premiumRoleId)) return 'premium';
    if (cfg.vipRoleId !== '0' && roles.has(cfg.vipRoleId)) return 'vip';
    if (data.premium_type === 1 || data.premium_type === 2) return 'booster';
    return 'free';
  } catch {
    return 'free';
  }
}

async function quotaFor(uid: string, username?: string) {
  const detectedTier = await getDiscordMemberTier(uid);

  return withDbLock(async () => {
    const db = await loadDb();
    const record = db.users[uid] ?? { used: 0, tier: 'free' as TierKey };
    if (TIER_RANK[detectedTier] > TIER_RANK[record.tier]) {
      record.tier = detectedTier;
    }
    if (username) {
      record.username = username;
    }
    db.users[uid] = record;
    await saveDb(db);

    const limit = LIMITS[record.tier];
    return {
      uid,
      username: record.username || uid,
      tier: record.tier,
      used: record.used,
      limit,
      remaining: Math.max(0, limit - record.used),
    };
  });
}

async function consumeQuota(uid: string, username?: string) {
  return withDbLock(async () => {
    const db = await loadDb();
    const record = db.users[uid] ?? { used: 0, tier: 'free' as TierKey };
    if (username) {
      record.username = username;
    }
    const limit = LIMITS[record.tier];
    if (record.used >= limit) {
      return null;
    }
    record.used += 1;
    db.users[uid] = record;
    await saveDb(db);

    return {
      uid,
      username: record.username || uid,
      tier: record.tier,
      used: record.used,
      limit,
      remaining: Math.max(0, limit - record.used),
    };
  });
}

function renderPopupResultHtml(options: {
  title: string;
  subtitle: string;
  detail: string;
  isError?: boolean;
  serverInvite?: string;
  postMessagePayload?: Record<string, unknown>;
}) {
  const safePayload = JSON.stringify(options.postMessagePayload || {}).replace(/</g, '\\u003c');
  const accentColor = options.isError ? '#f85149' : '#3fb950';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(options.title)} — Noah Shop</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #080a11;
        color: #f3f6ff;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        padding: 24px;
      }
      .card {
        max-width: 440px;
        width: 100%;
        background: #111521;
        border: 1px solid #242c3d;
        border-radius: 12px;
        padding: 24px;
      }
      .status {
        font-size: 12px;
        font-weight: 600;
        color: ${accentColor};
        margin-bottom: 8px;
      }
      h1 {
        font-size: 20px;
        margin: 0 0 8px 0;
      }
      p {
        font-size: 14px;
        line-height: 1.5;
        color: #8993a8;
        margin: 0 0 16px 0;
      }
      .actions {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
      }
      a, button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 10px 16px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        text-decoration: none;
        cursor: pointer;
        border: 1px solid #242c3d;
      }
      .primary {
        background: #5865f2;
        border-color: #5865f2;
        color: #ffffff;
      }
      .secondary {
        background: #080a11;
        color: #f3f6ff;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="status">${escapeHtml(options.subtitle)}</div>
      <h1>${escapeHtml(options.title)}</h1>
      <p>${escapeHtml(options.detail)}</p>
      <div class="actions">
        ${
          options.serverInvite && /^https?:\/\//i.test(options.serverInvite)
            ? `<a class="primary" href="${escapeHtml(options.serverInvite)}" target="_blank" rel="noopener noreferrer">Open Noah Shop Discord</a>`
            : ''
        }
        <button class="secondary" type="button" onclick="window.close()">Close Window</button>
      </div>
    </div>
    <script>
      (function () {
        var payload = ${safePayload};
        if (window.opener && payload && payload.type) {
          try {
            window.opener.postMessage(payload, '*');
          } catch (e) {}
          if (!${options.isError ? 'true' : 'false'}) {
            setTimeout(function () { window.close(); }, 900);
          }
        }
      })();
    </script>
  </body>
</html>`;
}

interface AuthedRequest extends Request {
  authUid?: string;
}

function requireBearerAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Authentication required. Connect Discord first.' });
    return;
  }
  const verified = verifyToken<{ uid: string; exp: number }>(match[1]);
  if (!verified || typeof verified.uid !== 'string') {
    res.status(401).json({ error: 'Session expired. Reconnect Discord to refresh.' });
    return;
  }
  req.authUid = verified.uid;
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/config', (_req, res) => {
    const cfg = getEnvConfig();
    res.json({
      configured: cfg.configured,
      missingKeys: cfg.missingKeys,
      redirectUri: cfg.redirectUri,
      serverInvite: cfg.serverInvite,
      limits: LIMITS,
    });
  });

  app.get('/api/auth/url', (_req, res) => {
    const cfg = getEnvConfig();
    if (!cfg.configured) {
      res.status(503).json({
        error: 'Discord OAuth is not configured yet.',
        missingKeys: cfg.missingKeys,
        redirectUri: cfg.redirectUri,
      });
      return;
    }

    const state = signToken({
      nonce: crypto.randomBytes(16).toString('hex'),
      exp: Date.now() + 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: cfg.clientId,
      redirect_uri: cfg.redirectUri,
      response_type: 'code',
      scope: 'identify guilds.join',
      prompt: 'consent',
      state,
    });

    res.json({
      url: `https://discord.com/oauth2/authorize?${params.toString()}`,
      redirectUri: cfg.redirectUri,
    });
  });

  // Direct route kept for compatibility with /join links
  app.get(['/join', '/join/'], (_req, res) => {
    const cfg = getEnvConfig();
    if (!cfg.configured) {
      res
        .status(503)
        .send(
          renderPopupResultHtml({
            title: 'Discord OAuth Setup Needed',
            subtitle: 'Configuration incomplete',
            detail: `Missing environment variables: ${cfg.missingKeys.join(', ')}. Configure them in Settings -> Secrets and register ${cfg.redirectUri} in Discord Developer Portal.`,
            isError: true,
          })
        );
      return;
    }

    const state = signToken({
      nonce: crypto.randomBytes(16).toString('hex'),
      exp: Date.now() + 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: cfg.clientId,
      redirect_uri: cfg.redirectUri,
      response_type: 'code',
      scope: 'identify guilds.join',
      prompt: 'consent',
      state,
    });
    res.redirect(`https://discord.com/oauth2/authorize?${params.toString()}`);
  });

  app.get(['/callback', '/callback/'], async (req, res) => {
    const cfg = getEnvConfig();
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const oauthError = typeof req.query.error === 'string' ? req.query.error : '';

    if (oauthError) {
      res.status(400).send(
        renderPopupResultHtml({
          title: 'Authorization Cancelled',
          subtitle: 'Discord OAuth declined',
          detail: 'You cancelled the Discord authorization prompt. Close this window to try again.',
          isError: true,
          postMessagePayload: {
            type: 'NOAH_OAUTH_RESULT',
            status: 'error',
            message: 'Discord authorization was cancelled.',
          },
        })
      );
      return;
    }

    if (!code || !state || !verifyToken(state)) {
      res.status(400).send(
        renderPopupResultHtml({
          title: 'Invalid Authorization State',
          subtitle: 'Security check failed',
          detail: 'Authorization code or security state was missing or expired. Please start again.',
          isError: true,
          postMessagePayload: {
            type: 'NOAH_OAUTH_RESULT',
            status: 'error',
            message: 'Authorization state expired. Please retry.',
          },
        })
      );
      return;
    }

    if (!cfg.configured) {
      res.status(503).send(
        renderPopupResultHtml({
          title: 'Server Configuration Incomplete',
          subtitle: 'Missing secrets',
          detail: `Set ${cfg.missingKeys.join(', ')} in server environment variables.`,
          isError: true,
        })
      );
      return;
    }

    try {
      const tokenBody = new URLSearchParams({
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        grant_type: 'authorization_code',
        code,
        redirect_uri: cfg.redirectUri,
      });

      const tokenRes = await fetch(`${DISCORD_API}/oauth2/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: tokenBody.toString(),
        signal: AbortSignal.timeout(10000),
      });
      const tokenJson = (await tokenRes.json()) as { access_token?: string; error?: string };

      if (!tokenRes.ok || !tokenJson.access_token) {
        res.status(400).send(
          renderPopupResultHtml({
            title: 'Discord Token Exchange Failed',
            subtitle: 'OAuth error',
            detail: `Discord returned: ${tokenJson.error || 'invalid_grant'}. Verify your Redirect URI matches ${cfg.redirectUri}.`,
            isError: true,
            postMessagePayload: {
              type: 'NOAH_OAUTH_RESULT',
              status: 'error',
              message: `Auth failed: ${tokenJson.error || 'invalid_grant'}`,
            },
          })
        );
        return;
      }

      const meRes = await fetch(`${DISCORD_API}/users/@me`, {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
        signal: AbortSignal.timeout(10000),
      });
      const meJson = (await meRes.json()) as {
        id?: string;
        username?: string;
        global_name?: string | null;
      };

      if (!meRes.ok || !meJson.id) {
        res.status(400).send(
          renderPopupResultHtml({
            title: 'Could Not Read Discord Profile',
            subtitle: 'Profile lookup failed',
            detail: 'Unable to fetch your Discord user ID. Please try again.',
            isError: true,
          })
        );
        return;
      }

      const uid = String(meJson.id);
      const displayName = meJson.global_name || meJson.username || uid;
      const sessionToken = signToken({
        uid,
        exp: Date.now() + 24 * 60 * 60 * 1000,
      });

      const quota = await quotaFor(uid, displayName);
      if (quota.remaining <= 0) {
        res.send(
          renderPopupResultHtml({
            title: `Join Limit Reached (${quota.tier.toUpperCase()})`,
            subtitle: `${quota.used}/${quota.limit} joins used`,
            detail:
              'Free 50 · Booster 150 · VIP 250 · Premium 450. Upgrade your role in the Noah Shop server for higher capacity.',
            isError: true,
            serverInvite: cfg.serverInvite,
            postMessagePayload: {
              type: 'NOAH_OAUTH_RESULT',
              status: 'limit_reached',
              sessionToken,
              quota,
              serverInvite: cfg.serverInvite,
            },
          })
        );
        return;
      }

      const joinRes = await fetch(
        `${DISCORD_API}/guilds/${encodeURIComponent(cfg.guildId)}/members/${encodeURIComponent(uid)}`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bot ${cfg.botToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ access_token: tokenJson.access_token }),
          signal: AbortSignal.timeout(10000),
        }
      );

      if (joinRes.status === 204) {
        res.send(
          renderPopupResultHtml({
            title: `Welcome back, ${displayName}`,
            subtitle: 'Already a member — no quota consumed',
            detail: `Tier: ${quota.tier.toUpperCase()} · Used ${quota.used}/${quota.limit} · ${quota.remaining} joins remaining.`,
            serverInvite: cfg.serverInvite,
            postMessagePayload: {
              type: 'NOAH_OAUTH_RESULT',
              status: 'already_member',
              sessionToken,
              quota,
              serverInvite: cfg.serverInvite,
            },
          })
        );
        return;
      }

      if (joinRes.status === 201) {
        const updated = (await consumeQuota(uid, displayName)) || quota;
        res.send(
          renderPopupResultHtml({
            title: `Welcome to Noah Shop, ${displayName}!`,
            subtitle: 'Joined Discord server',
            detail: `Tier: ${updated.tier.toUpperCase()} · Used ${updated.used}/${updated.limit} · ${updated.remaining} joins left.`,
            serverInvite: cfg.serverInvite,
            postMessagePayload: {
              type: 'NOAH_OAUTH_RESULT',
              status: 'joined',
              sessionToken,
              quota: updated,
              serverInvite: cfg.serverInvite,
            },
          })
        );
        return;
      }

      const errText = await joinRes.text();
      res.status(500).send(
        renderPopupResultHtml({
          title: 'Server Join Failed',
          subtitle: `Discord API status ${joinRes.status}`,
          detail: errText.slice(0, 220) || 'Unable to add member to guild.',
          isError: true,
          postMessagePayload: {
            type: 'NOAH_OAUTH_RESULT',
            status: 'error',
            message: `Join failed (${joinRes.status}). Check Bot permissions and Guild ID.`,
          },
        })
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unexpected server error';
      res.status(500).send(
        renderPopupResultHtml({
          title: 'OAuth Processing Error',
          subtitle: 'Network failure',
          detail: msg,
          isError: true,
        })
      );
    }
  });

  app.get('/api/quota/me', requireBearerAuth, async (req: AuthedRequest, res) => {
    const cfg = getEnvConfig();
    const quota = await quotaFor(req.authUid!);
    res.json({
      quota,
      serverInvite: cfg.serverInvite,
    });
  });

  app.post('/api/orders', async (req, res) => {
    const body = req.body as Partial<StoredOrder> | undefined;
    if (!body || !Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({ error: 'Order must contain at least one item.' });
      return;
    }

    const contact = typeof body.contact === 'string' ? body.contact.trim() : '';
    const paymentMethod = typeof body.paymentMethod === 'string' ? body.paymentMethod.trim() : 'Card';
    if (contact.length < 3 || contact.length > 120) {
      res.status(400).json({ error: 'Valid contact email or Discord handle is required.' });
      return;
    }

    // Recompute totals server-side from item unit prices and promo code
    const sanitizedItems = body.items.slice(0, 20).map((item) => {
      const count = Math.max(1, Math.min(50, Math.floor(Number(item.count) || 1)));
      const lineTotalUsd = Math.max(0, Number(item.lineTotalUsd) || 0);
      return {
        id: String(item.id || '').slice(0, 80),
        title: String(item.title || 'Service Package').slice(0, 120),
        categoryLabel: String(item.categoryLabel || 'Member Joins').slice(0, 60),
        inviteCode: String(item.inviteCode || '')
          .replace(/[^A-Za-z0-9-]/g, '')
          .slice(0, 32),
        quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
        unitLabel: String(item.unitLabel || 'members').slice(0, 32),
        pacingLabel: String(item.pacingLabel || 'Natural Drip').slice(0, 60),
        addons: Array.isArray(item.addons)
          ? item.addons.slice(0, 6).map((a) => String(a).slice(0, 80))
          : [],
        unitPriceUsd: lineTotalUsd,
        lineTotalUsd,
        count,
      };
    });

    if (sanitizedItems.some((item) => !item.inviteCode)) {
      res.status(400).json({ error: 'Every item requires a valid Discord invite code.' });
      return;
    }

    const subtotalUsd = Number(
      sanitizedItems.reduce((sum, item) => sum + item.lineTotalUsd * item.count, 0).toFixed(2)
    );
    const promoCode =
      typeof body.promoCode === 'string' && body.promoCode.trim().toUpperCase() === 'NOAH10'
        ? 'NOAH10'
        : null;
    const discountUsd = promoCode ? Number((subtotalUsd * 0.1).toFixed(2)) : 0;
    const totalUsd = Math.max(0, Number((subtotalUsd - discountUsd).toFixed(2)));

    const receipt: StoredOrder = {
      orderId: `NS-${crypto.randomInt(1000, 9999)}`,
      createdAt: new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      contact,
      paymentMethod: paymentMethod.slice(0, 40),
      items: sanitizedItems,
      subtotalUsd,
      discountUsd,
      promoCode,
      totalUsd,
      status: 'Confirmed — Queued for Delivery',
    };

    await withDbLock(async () => {
      const db = await loadDb();
      db.orders = [receipt, ...db.orders].slice(0, 100);
      await saveDb(db);
    });

    res.status(201).json({ receipt });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Noah Shop server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Noah Shop server:', err);
  process.exit(1);
});
