import { parse } from 'graphql';
import { expect, test } from 'vitest';
import { getOperationName } from '../../src/index.js';

test('string', () => {
  expect(getOperationName('query MyOp { some_model { id } another_model { id } }')).toBe('MyOp');
  expect(getOperationName('{ some_model { id } another_model { id } }')).toBe(null);
});

test('DocumentNode', () => {
  expect(getOperationName(parse('query MyOp { some_model { id } another_model { id } }'))).toBe('MyOp');
  expect(getOperationName(parse('{ some_model { id } another_model { id } }'))).toBe(null);
});
