import type { LayoutsParam, LoggingEvent } from 'log4js';
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { createApp } from '../../src/index.js';
import { type Listening, listen } from '../helper.js';

interface Record {
  level: string;
  json: any;
  text: string;
}

const records: Record[] = [];
let server: Listening;

// a log4js appender that keeps each log line formatted by the json layout and by the basic (text) layout
const recorder = {
  configure: (_config: unknown, layouts?: LayoutsParam) => {
    const json = layouts!.layout('json', {} as any);
    return (event: LoggingEvent) => {
      records.push({
        level: event.level.levelStr,
        json: JSON.parse(json(event)),
        text: layouts!.basicLayout(event),
      });
    };
  },
};

class CodedError extends Error {
  _code = 'ALREADY_EXISTS';
  ignorable = true;
}

beforeAll(async () => {
  const app = createApp({
    project_name: 'logger-test',
    project_root: import.meta.dirname,
    log4js_config: {
      appenders: { recorder: { type: recorder } },
      categories: { default: { appenders: ['recorder'], level: 'info' } },
    },
    routers: {
      '/api': (router) => {
        router.getPromise('/ok', async () => ({ ok: true }));
        router.post('/body', (req, res) => {
          res.sendResult({ ok: true });
        });
        router.get('/redirect', (_req, res) => {
          res.redirect('/api/ok');
        });
        router.get('/fail', (_req, res) => {
          res.sendError(new Error('failed'), new Error('root cause'));
        });
        router.get('/coded', (_req, res) => {
          res.sendError(new CodedError('message'));
        });
        router.get('/for-logging', (_req, res) => {
          res.sendResult({ secret: 'value' }, { summary: 'hidden' });
        });
        router.getPromise('/result-for-logging', async (_req, res) => {
          res.result_for_logging = { count: 3 };
          return [1, 2, 3];
        });
        router.get('/skip', (req, res) => {
          req.skip_logging = true;
          res.sendResult({});
        });
      },
    },
  });
  server = await listen(app);
});

afterAll(async () => {
  await server.close();
});

beforeEach(() => {
  records.length = 0;
});

async function request(path: string, init?: RequestInit): Promise<Record> {
  const res = await fetch(`${server.base}${path}`, init);
  await res.arrayBuffer();
  // the log line is written when the response finishes
  await vi.waitFor(() => {
    expect(records).toHaveLength(1);
  });
  return records[0];
}

test('요청과 응답을 JSON 으로 기록한다', async () => {
  const record = await request('/api/ok/?a=1&b=2', {
    headers: { 'user-agent': 'test-agent', referer: 'http://example.com/', 'x-forwarded-for': '203.0.113.1' },
  });
  expect(record.level).toBe('INFO');
  expect(record.json).toMatchObject({
    loglevel: 'INFO',
    service_name: 'logger-test',
    session: '',
    session_changed: true,
    request_method: 'GET',
    request_url: '/api/ok',
    response: 200,
    clientip: '203.0.113.1',
    httpversion: '1.1',
    referrer: 'http://example.com/',
    agent: 'test-agent',
    request_params: { a: '1', b: '2' },
    request_body: {},
    response_data: { ok: true },
  });
  expect(record.json['@timestamp']).toMatch(/^\d{4}-\d\d-\d\dT/);
  expect(record.json.response_time).toBeTypeOf('number');
});

test('요청 본문을 기록한다', async () => {
  const record = await request('/api/body', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'crary' }),
  });
  expect(record.json).toMatchObject({ request_method: 'POST', request_body: { name: 'crary' } });
});

test('3xx 는 WARN 으로 기록한다', async () => {
  const record = await request('/api/redirect', { redirect: 'manual' });
  expect(record.level).toBe('WARN');
  expect(record.json.response).toBe(302);
});

test('4xx 는 ERROR 로 에러 정보와 함께 기록한다', async () => {
  const record = await request('/api/fail');
  expect(record.level).toBe('ERROR');
  expect(record.json).toMatchObject({ response: 400, error_message: 'failed' });
  expect(record.json.error_stack).toHaveLength(3);
  // project_root is removed from the stack
  expect(record.json.error_stack.join('\n')).not.toContain(import.meta.dirname);
  expect(record.text).toContain('E] failed CAUSED BY root cause');
});

test('_code 가 있는 에러는 코드를 기록하고 스택은 남기지 않는다', async () => {
  const record = await request('/api/coded');
  expect(record.json).toMatchObject({
    error_code: 'ALREADY_EXISTS',
    error_message: 'ALREADY_EXISTS',
    error_ignorable: true,
  });
  expect(record.json).not.toHaveProperty('error_stack');
});

test('로깅용 데이터를 따로 줄 수 있다', async () => {
  expect((await request('/api/for-logging')).json.response_data).toStrictEqual({ summary: 'hidden' });
});

test('result_for_logging 으로 로깅용 데이터를 정할 수 있다', async () => {
  expect((await request('/api/result-for-logging')).json.response_data).toStrictEqual({ count: 3 });
});

test('세션 쿠키에서 받은 세션 ID 를 기록한다', async () => {
  const record = await request('/api/ok', { headers: { cookie: 'connect.sid=s:abcdefghij.signature' } });
  expect(record.json).toMatchObject({ session_given: 'abcdef', session_changed: true });
});

test('사람이 읽는 형식으로도 기록한다', async () => {
  const record = await request('/api/ok?a=1', { headers: { 'user-agent': 'test-agent' } });
  expect(record.text).toContain('"GET /api/ok HTTP/1.1" 200 - "" "test-agent"');
  expect(record.text).toContain('I] q: {"a":"1"}, b: {}, f: []');
  expect(record.text).toContain('O] {"ok":true}');
});

test('skip_logging 이면 기록하지 않는다', async () => {
  const res = await fetch(`${server.base}/api/skip`);
  await res.arrayBuffer();
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(records).toHaveLength(0);
});
