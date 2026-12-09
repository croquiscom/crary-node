import { expect, test } from 'vitest';
import { run } from '../../src/cli/check-deprecated.js';
import { captureLog, fixture } from '../cli_helper.js';

const argv = ['node', 'check-deprecated', fixture('schema.graphql'), fixture('deprecated-queries.graphql')];

test('쿼리마다 deprecated 필드와 인자를 알려준다', async () => {
  const output = await captureLog(() => run(argv));
  const sections = output
    .split('='.repeat(120))
    .slice(1)
    .map((section) => section.trim());
  expect(sections).toStrictEqual([
    `query getUser { user(id: "1") { id name } }\n${'-'.repeat(80)}\nNo deprecated fields found`,
    `query getUserByName { user(id: "1", name: "crary") { nickname } }\n${'-'.repeat(80)}\nQuery.user(name) is deprecated\nUser.nickname is deprecated`,
    `mutation noop { __typename }\n${'-'.repeat(80)}\nNo deprecated fields found`,
    `query legacy { legacyUsers { id } }\n${'-'.repeat(80)}\nQuery.legacyUsers is deprecated`,
  ]);
});

test('인자가 모자라면 사용법을 알려준다', async () => {
  await expect(run(['node', 'check-deprecated'])).rejects.toThrow('Usage: check-deprecated');
});
