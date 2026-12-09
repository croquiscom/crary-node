import { expect, test } from 'vitest';
import { run } from '../../src/cli/check-used.js';
import { captureLog, fixture } from '../cli_helper.js';

const argv = ['node', 'check-used', fixture('schema.graphql'), fixture('used-queries.txt')];

test('타입, 필드, 인자마다 쓰이는지 알려준다', async () => {
  const output = await captureLog(() => run(argv));
  expect(output).toBe(
    [
      'type Query: no reference',
      '  Query.user: used',
      '    (id): used',
      '    (name): never(deprecated)',
      '  Query.users: used',
      '    (filter): used',
      '  Query.legacyUsers: never(deprecated)',
      'type User: no reference',
      '  User.id: used',
      '  User.name: used',
      '  User.nickname: used(deprecated)',
      '  User.posts: never',
      'type Post: never',
      '  Post.id: never',
      '  Post.title: never',
      'input UserFilter: used',
      '  UserFilter.name: never',
      '  UserFilter.age: never',
      'type Unused: never',
      '  Unused.id: never',
    ].join('\n'),
  );
});

test('필드를 지정하면 그 필드를 쓰는 쿼리를 보여준다', async () => {
  const output = await captureLog(() => run([...argv, 'Query.user']));
  expect(output).toContain('type Query: no reference');
  expect(output).toContain('Used by 2 queries');
  expect(output).toContain('query getUser {\n  user(id: "1") {\n    id\n    name\n  }\n}');
  expect(output).toContain('query getUserAgain {');
  expect(output).not.toContain('query getUsers(');
});

test('타입을 지정하면 그 타입의 필드를 쓰는 쿼리를 모두 보여준다', async () => {
  const output = await captureLog(() => run([...argv, 'User']));
  expect(output).toContain('type User: no reference');
  expect(output).toContain('Used by 3 queries');
});

test('인자가 모자라면 사용법을 알려준다', async () => {
  await expect(run(['node', 'check-used', 'schema.graphql'])).rejects.toThrow('Usage: check-used');
});
