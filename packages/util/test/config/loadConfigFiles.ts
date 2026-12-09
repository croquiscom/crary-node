import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest';
import { loadConfig } from '../../src/index.js';

// config directories written as plain .js files, as an application ships them
let root: string;

function writeConfigDir(name: string, type: 'module' | 'commonjs', files: Record<string, object>) {
  const dir = path.join(root, name);
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ type }));
  for (const [file, config] of Object.entries(files)) {
    const body =
      type === 'module'
        ? `export default ${JSON.stringify(config)};\n`
        : `Object.defineProperty(exports, '__esModule', { value: true });\nexports.default = ${JSON.stringify(config)};\n`;
    fs.writeFileSync(path.join(dir, `${file}.js`), body);
  }
  return dir;
}

let esm_dir: string;
let cjs_dir: string;
let alpha_dir: string;

beforeAll(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'crary-util-config-'));
  const files: Record<string, object> = { default: { env: 'default', base: true, nested: { a: 1, b: 2 } } };
  for (const env of ['production', 'real-prod', 'dev-default', 'dev-mine', 'real-dev-default']) {
    files[env] = { env };
  }
  esm_dir = writeConfigDir('esm', 'module', files);
  cjs_dir = writeConfigDir('cjs', 'commonjs', files);
  alpha_dir = writeConfigDir('alpha', 'module', {
    default: { env: 'default' },
    alpha: { env: 'alpha' },
    'real-alpha': { env: 'real-alpha' },
  });
});

afterAll(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

test.each([
  ['production', 'production'],
  ['beta', 'production'],
  ['beta-new', 'production'],
  ['real-prod', 'real-prod'],
  ['real-beta', 'real-prod'],
  ['real-beta-new', 'real-prod'],
  ['dev-mine', 'dev-mine'],
  ['dev-other', 'dev-default'],
  ['real-dev-other', 'real-dev-default'],
])('env=%s 이면 %s 설정을 읽는다', (env, expected) => {
  expect(loadConfig(esm_dir, undefined, env)).toStrictEqual({ env: expected, base: true, nested: { a: 1, b: 2 } });
});

test.each([
  ['dev-other', 'alpha'],
  ['real-dev-other', 'real-alpha'],
])('env=%s 이고 dev-default 가 없으면 %s 설정을 읽는다', (env, expected) => {
  expect(loadConfig(alpha_dir, undefined, env)).toStrictEqual({ env: expected });
});

test('CommonJS 설정 파일도 읽는다', () => {
  expect(loadConfig(cjs_dir, undefined, 'beta')).toStrictEqual({
    env: 'production',
    base: true,
    nested: { a: 1, b: 2 },
  });
});

test('env 를 주지 않으면 NODE_ENV 를 쓴다', () => {
  vi.stubEnv('NODE_ENV', 'real-beta');
  expect(loadConfig(esm_dir)).toMatchObject({ env: 'real-prod' });
});

test('환경 설정이 없으면 기본 설정만 쓰고 알려준다', () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  expect(loadConfig(esm_dir, undefined, 'unknown')).toMatchObject({ env: 'default' });
  expect(log).toHaveBeenCalledWith('Cannot find configs for env=unknown');
});

test('대체 설정을 정하는 함수를 줄 수 있다', () => {
  const getAltEnv = (env: string) => (env === 'staging' ? ['missing', 'real-prod'] : []);
  expect(loadConfig(esm_dir, getAltEnv, 'staging')).toMatchObject({ env: 'real-prod' });
  // the custom function replaces the default rules
  vi.spyOn(console, 'log').mockImplementation(() => {});
  expect(loadConfig(esm_dir, getAltEnv, 'beta')).toMatchObject({ env: 'default' });
});

test('읽은 설정을 바꿔도 다음에 읽는 설정에는 영향이 없다', () => {
  const first = loadConfig<any>(esm_dir, undefined, 'production');
  first.nested.a = 100;
  first.added = true;
  expect(loadConfig(esm_dir, undefined, 'production')).toStrictEqual({
    env: 'production',
    base: true,
    nested: { a: 1, b: 2 },
  });
});

test('기본 설정 파일이 없으면 실패한다', () => {
  expect(() => loadConfig(path.join(root, 'missing'))).toThrow();
});
