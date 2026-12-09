import { expect, test } from 'vitest';
import { shrinkStackTrace } from '../../src/index.js';

const stack = [
  'Error: failed',
  '    at response.setError (/app/node_modules/@croquiscom/crary-express/lib/response.js:10:5)',
  '    at response.sendError (/app/node_modules/@croquiscom/crary-express/lib/response.js:20:5)',
  '    at handler (/app/src/routes/user.js:1:1)',
  '    at next (/app/src/routes/index.js:2:2)',
  '    at main (/app/src/index.js:3:3)',
  '    at run (/app/src/run.js:4:4)',
].join('\n');

test('setError 호출 다음 줄부터 남기고 프로젝트 경로를 지운다', () => {
  expect(shrinkStackTrace(stack, '/app/')).toStrictEqual([
    'at response.sendError (node_modules/@croquiscom/crary-express/lib/response.js:20:5)',
    'at handler (src/routes/user.js:1:1)',
    'at next (src/routes/index.js:2:2)',
  ]);
});

test('줄 수를 지정할 수 있다', () => {
  expect(shrinkStackTrace(stack, '/app/', 1)).toStrictEqual([
    'at response.sendError (node_modules/@croquiscom/crary-express/lib/response.js:20:5)',
  ]);
});

test('setError 호출이 없으면 첫 줄만 뺀다', () => {
  const plain = ['Error: failed', '    at a (/app/a.js:1:1)', '    at b (/app/b.js:2:2)'].join('\n');
  expect(shrinkStackTrace(plain, '/app/')).toStrictEqual(['at a (a.js:1:1)', 'at b (b.js:2:2)']);
});
