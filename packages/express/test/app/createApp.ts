import os from 'node:os';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { type Application, createApp } from '../../src/index.js';
import { type Listening, listen } from '../helper.js';

let server: Listening;
let hooked_app: Application | undefined;

beforeAll(async () => {
  const app = createApp({
    project_root: '/project',
    max_body_size: '1kb',
    hooks: {
      after_create_app: (app) => {
        hooked_app = app;
        app.get('/hooked', (_req, res) => {
          res.json({ hooked: true });
        });
      },
    },
    routers: {
      '': (router) => {
        router.get('/ip', (req, res) => {
          res.json({ ip: req.ip });
        });
        router.post('/body', (req, res) => {
          res.json({ body: req.body });
        });
        router.get('/large', (_req, res) => {
          res.json({ text: 'x'.repeat(10000) });
        });
        router.get('/cookies', (req, res) => {
          res.json({ cookies: req.cookies });
        });
        router.get('/throw', () => {
          throw new Error('thrown');
        });
        router.get('/throw-status', () => {
          throw Object.assign(new Error('gone'), { status: 410 });
        });
        router.get('/next-string', (_req, _res, next) => {
          next('message only');
        });
      },
      '/v1': (router, app) => {
        router.get('/hello', (_req, res) => {
          res.json({ hello: 'v1', same_app: app === hooked_app });
        });
      },
    },
  });
  server = await listen(app);
});

afterAll(async () => {
  await server.close();
});

test('after_create_app 훅은 다른 미들웨어보다 먼저 앱을 받는다', async () => {
  const res = await fetch(`${server.base}/hooked`);
  expect(await res.json()).toStrictEqual({ hooked: true });
});

test('경로별로 라우터를 등록한다', async () => {
  const res = await fetch(`${server.base}/v1/hello`);
  expect(await res.json()).toStrictEqual({ hello: 'v1', same_app: true });
  expect((await fetch(`${server.base}/hello`)).status).toBe(404);
});

test('X-Powered-By 헤더를 숨긴다', async () => {
  const res = await fetch(`${server.base}/ip`);
  expect(res.headers.get('x-powered-by')).toBeNull();
});

test('기본으로 프록시를 신뢰해 X-Forwarded-For 의 주소를 쓴다', async () => {
  const res = await fetch(`${server.base}/ip`, { headers: { 'x-forwarded-for': '203.0.113.1' } });
  expect(await res.json()).toStrictEqual({ ip: '203.0.113.1' });
});

test('JSON 과 urlencoded 본문을 읽는다', async () => {
  const json = await fetch(`${server.base}/body`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ a: 1 }),
  });
  expect(await json.json()).toStrictEqual({ body: { a: 1 } });

  const form = await fetch(`${server.base}/body`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'items[]=1&items[]=2&nested[key]=value',
  });
  expect(await form.json()).toStrictEqual({ body: { items: ['1', '2'], nested: { key: 'value' } } });
});

test('euc-kr 로 선언한 본문도 utf-8 로 읽는다', async () => {
  const res = await fetch(`${server.base}/body`, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=EUC-KR' },
    body: JSON.stringify({ name: '크래리' }),
  });
  expect(res.status).toBe(200);
  expect(await res.json()).toStrictEqual({ body: { name: '크래리' } });
});

test('max_body_size 를 넘는 본문은 413 으로 거절한다', async () => {
  const res = await fetch(`${server.base}/body`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: 'x'.repeat(2000) }),
  });
  expect(res.status).toBe(413);
  expect(await res.json()).toStrictEqual({ error: 'request entity too large' });
});

test('응답을 압축한다', async () => {
  const res = await fetch(`${server.base}/large`, { headers: { 'accept-encoding': 'gzip' } });
  expect(res.headers.get('content-encoding')).toBe('gzip');
  expect((await res.json()).text).toHaveLength(10000);
});

test('쿠키를 읽는다', async () => {
  const res = await fetch(`${server.base}/cookies`, { headers: { cookie: 'a=1; b=2' } });
  expect(await res.json()).toStrictEqual({ cookies: { a: '1', b: '2' } });
});

test('처리하지 못한 에러는 500 으로 보낸다', async () => {
  const res = await fetch(`${server.base}/throw`);
  expect(res.status).toBe(500);
  expect(res.headers.get('content-type')).toBe('application/json; charset=utf-8');
  expect(await res.json()).toStrictEqual({ error: 'thrown' });
});

test('에러의 status 를 상태 코드로 쓴다', async () => {
  const res = await fetch(`${server.base}/throw-status`);
  expect(res.status).toBe(410);
  expect(await res.json()).toStrictEqual({ error: 'gone' });
});

test('Error 가 아닌 값으로 next 를 불러도 에러로 보낸다', async () => {
  const res = await fetch(`${server.base}/next-string`);
  expect(res.status).toBe(500);
  expect(await res.json()).toStrictEqual({ error: 'message only' });
});

test('/api/check 는 서버 상태를 알려주고, 세션이 없으면 400 이다', async () => {
  const res = await fetch(`${server.base}/api/check`);
  expect(res.status).toBe(400);
  const data = await res.json();
  expect(data).toMatchObject({
    dir: '/project',
    hostname: os.hostname(),
    nodejs: process.version,
    session: false,
  });
  expect(data.memory.rss).toBeTypeOf('number');
  expect(data.uptime).toBeTypeOf('number');
});

test('trust_proxy 를 끌 수 있다', async () => {
  const app = createApp({
    project_root: '/project',
    trust_proxy: false,
    routers: {
      '': (router) => {
        router.get('/ip', (req, res) => {
          res.json({ ip: req.ip });
        });
      },
    },
  });
  const other = await listen(app);
  try {
    const res = await fetch(`${other.base}/ip`, { headers: { 'x-forwarded-for': '203.0.113.1' } });
    expect((await res.json()).ip).not.toBe('203.0.113.1');
  } finally {
    await other.close();
  }
});
