import { afterAll, beforeAll, expect, test } from 'vitest';
import { createApp } from '../../src/index.js';
import { type Listening, listen } from '../helper.js';

let server: Listening;

class TableError extends Error {
  _table = { en: 'Not found', ko: '찾을 수 없습니다' };
}

beforeAll(async () => {
  const app = createApp({
    project_root: import.meta.dirname,
    errors: { NOT_FOUND: new TableError('NOT_FOUND') },
    routers: {
      '': (router) => {
        router.use((req, _res, next) => {
          if (req.query.language) {
            (req as any).session = { language: req.query.language };
          }
          next();
        });
        router.get('/result', (_req, res) => {
          res.sendResult({ a: 1 });
        });
        router.get('/result-status', (_req, res) => {
          res.sendResult(201, { created: true });
        });
        router.get('/result-preset-status', (_req, res) => {
          res.status(202);
          res.sendResult({ accepted: true }, { for_logging: true });
        });
        router.get('/error', (_req, res) => {
          res.sendError(new Error('bad'));
        });
        router.get('/error-status', (_req, res) => {
          res.sendError(500, new Error('internal'), new Error('cause'));
        });
        router.get('/error-preset-status', (_req, res) => {
          res.status(401).sendError(new Error('login required'));
        });
        router.get('/error-code', (_req, res) => {
          res.sendError('NOT_FOUND' as any);
        });
        router.get('/error-unknown-code', (_req, res) => {
          res.sendError('UNKNOWN' as any);
        });
      },
    },
  });
  server = await listen(app);
});

afterAll(async () => {
  await server.close();
});

async function get(path: string) {
  const res = await fetch(`${server.base}${path}`);
  return { status: res.status, type: res.headers.get('content-type'), body: await res.json() };
}

test('sendResult 는 JSON 을 보낸다', async () => {
  expect(await get('/result')).toStrictEqual({
    status: 200,
    type: 'application/json; charset=utf-8',
    body: { a: 1 },
  });
});

test('sendResult 에 상태 코드를 줄 수 있다', async () => {
  expect(await get('/result-status')).toMatchObject({ status: 201, body: { created: true } });
});

test('sendResult 는 미리 정한 상태 코드를 유지하고 로깅용 데이터는 보내지 않는다', async () => {
  expect(await get('/result-preset-status')).toMatchObject({ status: 202, body: { accepted: true } });
});

test('sendError 는 기본으로 400 을 보낸다', async () => {
  expect(await get('/error')).toStrictEqual({
    status: 400,
    type: 'application/json; charset=utf-8',
    body: { error: 'bad' },
  });
});

test('sendError 에 상태 코드를 줄 수 있다', async () => {
  expect(await get('/error-status')).toStrictEqual({
    status: 500,
    type: 'application/json; charset=utf-8',
    body: { error: 'internal' },
  });
});

test('sendError 는 미리 정한 상태 코드를 유지한다', async () => {
  expect(await get('/error-preset-status')).toMatchObject({ status: 401, body: { error: 'login required' } });
});

test('sendError 에 에러 코드를 주면 errors 설정에서 찾는다', async () => {
  expect(await get('/error-code')).toMatchObject({
    status: 400,
    body: { error: 'NOT_FOUND', description: 'Not found' },
  });
});

test('세션 언어에 맞는 설명을 보낸다', async () => {
  expect((await get('/error-code?language=ko')).body).toStrictEqual({
    error: 'NOT_FOUND',
    description: '찾을 수 없습니다',
  });
});

test('errors 설정에 없는 에러 코드는 그대로 메시지가 된다', async () => {
  expect((await get('/error-unknown-code')).body).toStrictEqual({ error: 'UNKNOWN' });
});
