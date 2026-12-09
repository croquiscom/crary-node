import { parse } from 'graphql';
import { expect, test } from 'vitest';
import { getOperationNameOrFirstField } from '../../src/index.js';

test('string', () => {
  expect(getOperationNameOrFirstField('query MyOp { some_model { id } another_model { id } }')).toBe('MyOp');
  expect(getOperationNameOrFirstField('{ some_model { id } another_model { id } }')).toBe('some_model');
});

test('DocumentNode', () => {
  expect(getOperationNameOrFirstField(parse('query MyOp { some_model { id } another_model { id } }'))).toBe('MyOp');
  expect(getOperationNameOrFirstField(parse('{ some_model { id } another_model { id } }'))).toBe('some_model');
});

test('ignore introspection field', () => {
  expect(
    getOperationNameOrFirstField('query MyOp { __typename some_model { id } another_model { id } }'),
  ).toStrictEqual('MyOp');
  expect(getOperationNameOrFirstField('{ __typename some_model { id } another_model { id } }')).toBe('some_model');
});
