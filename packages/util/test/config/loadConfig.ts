import { expect, test } from 'vitest';
import { loadConfig } from '../../src/index.js';

test('기본 설정을 로드한다', async () => {
  const config: any = loadConfig(`${import.meta.dirname}/sample`);

  const func = config?.nested?.func;
  delete config?.nested?.func;
  expect(func).toBeDefined();
  expect(func(5)).toBe(10);

  const prm = config?.nested?.prm;
  delete config?.nested?.prm;
  expect(prm).toBeDefined();
  expect(await prm).toBe('hello');

  expect(config).toStrictEqual({
    project: 'sample',
    nested: {
      env: 'default',
      nested: {
        leaf: 5,
      },
      und: undefined,
      nul: null,
    },
  });
});

test('환경별 설정을 포함한다', () => {
  const config: any = loadConfig(`${import.meta.dirname}/sample`, undefined, 'my-env');

  expect(config).toStrictEqual({
    project: 'sample',
    nested: {
      env: 'my-env',
      nested: {
        leaf: [1, 2],
      },
      und: undefined,
      nul: null,
      func: null,
      prm: undefined,
    },
  });
});

test('환경 설정에 기반이 되는 환경을 포함해 배열로 선언할 수 있다', () => {
  const config: any = loadConfig(`${import.meta.dirname}/sample`, undefined, 'my-env-alter');

  expect(config).toStrictEqual({
    project: 'sample',
    nested: {
      env: 'my-env-alter',
      nested: {
        leaf: null,
      },
      und: undefined,
      nul: null,
      func: null,
      prm: undefined,
    },
  });
});

test('대체 설정 파일을 읽는다', () => {
  const config: any = loadConfig(`${import.meta.dirname}/sample`, undefined, 'dev-order-team');

  expect(config).toStrictEqual({
    project: 'sample',
    nested: {
      env: 'dev-default',
      nested: {
        leaf: 5,
      },
      und: undefined,
      nul: null,
      func: null,
      prm: undefined,
    },
  });
});
