import { afterAll, beforeAll, expect, test } from 'vitest';
import { createApp, type RequestHandler } from '../../src/index.js';
import { type Listening, listen } from '../helper.js';

let server: Listening;

const forbidden: RequestHandler = (req, res, next) => {
  if (req.query.deny) {
    res.status(403).sendError(new Error('denied'));
  } else {
    next();
  }
};

beforeAll(async () => {
  const app = createApp({
    project_root: import.meta.dirname,
    routers: {
      '/api': (router) => {
        router.getPromise('/get', async (req) => ({ method: 'get', name: req.query.name }));
        router.postPromise('/post', async (req) => ({ method: 'post', body: req.body }));
        router.putPromise('/put', async () => ({ method: 'put' }));
        router.deletePromise('/delete', async () => ({ method: 'delete' }));
        router.getPromise('/empty', async () => undefined);
        router.getPromise('/array', async () => [1, 2, 3]);
        router.getPromise('/throw', async () => {
          throw new Error('failed');
        });
        router.getPromise('/status', async (_req, res) => {
          res.status(409);
          throw new Error('conflict');
        });
        router.getPromise('/middleware', forbidden, async () => ({ passed: true }));
      },
    },
  });
  server = await listen(app);
});

afterAll(async () => {
  await server.close();
});

async function call(method: string, path: string, body?: object) {
  const res = await fetch(`${server.base}/api${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, type: res.headers.get('content-type'), body: await res.json() };
}

test('getPromise 는 반환값을 JSON 으로 보낸다', async () => {
  expect(await call('GET', '/get?name=crary')).toStrictEqual({
    status: 200,
    type: 'application/json; charset=utf-8',
    body: { method: 'get', name: 'crary' },
  });
});

test('postPromise, putPromise, deletePromise 를 지원한다', async () => {
  expect((await call('POST', '/post', { a: 1 })).body).toStrictEqual({ method: 'post', body: { a: 1 } });
  expect((await call('PUT', '/put')).body).toStrictEqual({ method: 'put' });
  expect((await call('DELETE', '/delete')).body).toStrictEqual({ method: 'delete' });
});

test('반환값이 없으면 빈 객체를 보낸다', async () => {
  expect(await call('GET', '/empty')).toMatchObject({ status: 200, body: {} });
});

test('배열도 그대로 보낸다', async () => {
  expect((await call('GET', '/array')).body).toStrictEqual([1, 2, 3]);
});

test('예외가 나면 400 으로 에러를 보낸다', async () => {
  expect(await call('GET', '/throw')).toMatchObject({ status: 400, body: { error: 'failed' } });
});

test('예외가 나기 전에 정한 상태 코드를 유지한다', async () => {
  expect(await call('GET', '/status')).toMatchObject({ status: 409, body: { error: 'conflict' } });
});

test('앞에 일반 미들웨어를 둘 수 있다', async () => {
  expect(await call('GET', '/middleware')).toMatchObject({ status: 200, body: { passed: true } });
  expect(await call('GET', '/middleware?deny=1')).toMatchObject({ status: 403, body: { error: 'denied' } });
});
