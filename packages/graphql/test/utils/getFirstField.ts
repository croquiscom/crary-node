import { parse } from 'graphql';
import { expect, test } from 'vitest';
import { getFirstField } from '../../src/index.js';

test('string', () => {
  expect(getFirstField('query MyOp { some_model { id } another_model { id } }')).toBe('some_model');
  expect(getFirstField('{ some_model { id } another_model { id } }')).toBe('some_model');
});

test('DocumentNode', () => {
  expect(getFirstField(parse('query MyOp { some_model { id } another_model { id } }'))).toBe('some_model');
  expect(getFirstField(parse('{ some_model { id } another_model { id } }'))).toBe('some_model');
});

test('ignore introspection field', () => {
  expect(getFirstField('query MyOp { __typename some_model { id } another_model { id } }')).toBe('some_model');
  expect(getFirstField('{ __typename some_model { id } another_model { id } }')).toBe('some_model');
});
