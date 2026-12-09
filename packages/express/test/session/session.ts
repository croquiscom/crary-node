import net from 'node:net';
import expressSession from 'express-session';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createApp } from '../../src/index.js';
import { type Listening, listen } from '../helper.js';

const redis_host = process.env.REDIS_HOST ?? '127.0.0.1';
const redis_port = Number(process.env.REDIS_PORT ?? 6379);

async function isRedisAvailable() {
  return await new Promise<boolean>((resolve) => {
    const socket = net.connect(redis_port, redis_host);
    socket.setTimeout(500);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

const redis_available = await isRedisAvailable();
if (!redis_available && process.env.CI) {
  throw new Error(`Redis is not available at ${redis_host}:${redis_port}`);
}
if (!redis_available) {
  console.warn(`Redis is not available at ${redis_host}:${redis_port}; skipping session tests`);
}

// a prefix per run, so that the tests do not touch other keys
const prefix = `crary-test-${process.pid}`;

describe.skipIf(!redis_available)('Redis 세션', () => {
  let app: ReturnType<typeof createApp>;
  let server: Listening;
  let custom_module_called = false;

  beforeAll(async () => {
    app = createApp({
      project_root: import.meta.dirname,
      session: {
        redis: { host: redis_host, port: redis_port },
        redis_store_prefix: prefix,
        redis_connection_name: 'crary-express-test',
        ttl: 60,
        secret: 'secret',
        name: 'test.sid',
        same_site: 'lax',
        custom_module: Object.assign((options?: expressSession.SessionOptions) => {
          custom_module_called = true;
          return expressSession(options);
        }, expressSession),
      },
      routers: {
        '': (router) => {
          router.getPromise('/login', async (req) => {
            (req.session as any).user_id = 42;
            return { ok: true };
          });
          router.getPromise('/me', async (req) => ({ user_id: (req.session as any).user_id ?? null }));
          router.getPromise('/logout', async (req) => {
            await new Promise((resolve) => req.session.destroy(resolve));
            return { ok: true };
          });
        },
      },
    });
    server = await listen(app);
  });

  afterAll(async () => {
    await server.close();
    const client = app.session_redis_client!;
    const keys = await client.keys(`${prefix}:*`);
    if (keys.length > 0) {
      await client.del(keys);
    }
    client.destroy();
  });

  async function login() {
    const res = await fetch(`${server.base}/login`);
    const set_cookie = res.headers.get('set-cookie')!;
    return { set_cookie, cookie: set_cookie.split(';')[0] };
  }

  function sessionKey(cookie: string) {
    const sid = decodeURIComponent(cookie.split('=')[1]).slice(2).split('.')[0];
    return `${prefix}:sess:${sid}`;
  }

  test('custom_module 로 세션 미들웨어를 만든다', () => {
    expect(custom_module_called).toBe(true);
  });

  test('세션을 Redis 에 저장하고 다시 읽는다', async () => {
    const { set_cookie, cookie } = await login();
    expect(set_cookie).toMatch(/^test\.sid=s%3A/);
    // ttl is applied to the cookie as Expires
    const expires = Date.parse(/Expires=([^;]+)/.exec(set_cookie)![1]);
    expect(expires - Date.now()).toBeGreaterThan(55 * 1000);
    expect(expires - Date.now()).toBeLessThanOrEqual(60 * 1000);
    expect(set_cookie).toContain('HttpOnly');
    expect(set_cookie).toContain('SameSite=Lax');

    const client = app.session_redis_client!;
    const key = sessionKey(cookie);
    expect(JSON.parse((await client.get(key))!)).toMatchObject({ user_id: 42 });
    const ttl = await client.ttl(key);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(60);

    const res = await fetch(`${server.base}/me`, { headers: { cookie } });
    expect(await res.json()).toStrictEqual({ user_id: 42 });
  });

  test('세션을 쓰지 않은 요청에는 쿠키를 주지 않는다', async () => {
    const res = await fetch(`${server.base}/me`);
    expect(await res.json()).toStrictEqual({ user_id: null });
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  test('rolling 이 기본이라 요청마다 쿠키를 다시 준다', async () => {
    const { cookie } = await login();
    const res = await fetch(`${server.base}/me`, { headers: { cookie } });
    expect(res.headers.get('set-cookie')).toContain(cookie);
  });

  test('세션을 지우면 Redis 에서도 지운다', async () => {
    const { cookie } = await login();
    const client = app.session_redis_client!;
    expect(await client.exists(sessionKey(cookie))).toBe(1);
    await fetch(`${server.base}/logout`, { headers: { cookie } });
    expect(await client.exists(sessionKey(cookie))).toBe(0);
    const res = await fetch(`${server.base}/me`, { headers: { cookie } });
    expect(await res.json()).toStrictEqual({ user_id: null });
  });

  test('/api/check 는 세션이 있으면 200 이고 세션을 만들지 않는다', async () => {
    const client = app.session_redis_client!;
    const before = (await client.keys(`${prefix}:*`)).length;
    const res = await fetch(`${server.base}/api/check`);
    expect(res.status).toBe(200);
    expect((await res.json()).session).toBe(true);
    expect(res.headers.get('set-cookie')).toBeNull();
    expect((await client.keys(`${prefix}:*`)).length).toBe(before);
  });

  test('Redis 연결에 이름을 붙인다', async () => {
    const clients = await app.session_redis_client!.clientList();
    expect(clients.map((client) => client.name)).toContain('crary-express-test');
  });
});

describe.skipIf(!redis_available)('Redis 세션 옵션', () => {
  test('custom_ttl 로 세션마다 TTL 을 정한다', async () => {
    const app = createApp({
      project_root: import.meta.dirname,
      session: {
        redis: { host: redis_host, port: redis_port },
        redis_store_prefix: prefix,
        ttl: 60,
        custom_ttl: (sess: any) => (sess.remember ? 3000 : 30),
        secret: 'secret',
      },
      routers: {
        '': (router) => {
          router.getPromise('/login', async (req) => {
            (req.session as any).remember = req.query.remember === '1';
            return {};
          });
        },
      },
    });
    const server = await listen(app);
    const client = app.session_redis_client!;
    try {
      const ttlOf = async (remember: string) => {
        const res = await fetch(`${server.base}/login?remember=${remember}`);
        const sid = decodeURIComponent(res.headers.get('set-cookie')!.split(';')[0].split('=')[1])
          .slice(2)
          .split('.')[0];
        return await client.ttl(`${prefix}:sess:${sid}`);
      };
      expect(await ttlOf('1')).toBeGreaterThan(60);
      expect(await ttlOf('0')).toBeLessThanOrEqual(30);
    } finally {
      await server.close();
      const keys = await client.keys(`${prefix}:*`);
      if (keys.length > 0) {
        await client.del(keys);
      }
      client.destroy();
    }
  });
});
