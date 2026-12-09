import { expect, test } from 'vitest';
import { extractQueryList } from '../../src/cli/common.js';

test('여러 줄에 걸친 쿼리를 쿼리마다 한 줄로 나눈다', () => {
  const text = `
query a {
  user {
    id
  }
}

mutation b($id: ID!) {
  remove(id: $id)
}
fragment f on User {
  id
}
query c { x }
`;
  expect(extractQueryList(text)).toStrictEqual([
    'query a { user { id } }',
    'mutation b($id: ID!) { remove(id: $id) }',
    'fragment f on User { id }',
    'query c { x }',
  ]);
});

test('빈 텍스트는 빈 쿼리 하나가 된다', () => {
  expect(extractQueryList('')).toStrictEqual(['']);
});
