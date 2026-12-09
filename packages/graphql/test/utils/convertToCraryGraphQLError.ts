import { GraphQLError } from 'graphql';
import { expect, test } from 'vitest';
import { convertToCraryGraphQLError } from '../../src/index.js';

test('기본', () => {
  const error = convertToCraryGraphQLError({ message: 'User does not exist' });
  expect(error).toBeInstanceOf(GraphQLError);
  expect(error.message).toBe('User does not exist');
  expect(error.extensions).toStrictEqual({});
  expect(error.code).toBeUndefined();
  expect(error.ignorable).toBeUndefined();
});

test('extensions', () => {
  const error = convertToCraryGraphQLError({ message: 'User does not exist', extensions: { status: 404 } });
  expect(error).toBeInstanceOf(GraphQLError);
  expect(error.message).toBe('User does not exist');
  expect(error.extensions).toStrictEqual({ status: 404 });
  expect(error.code).toBeUndefined();
  expect(error.ignorable).toBeUndefined();
});

test('code', () => {
  const error = convertToCraryGraphQLError({
    message: 'User does not exist',
    extensions: { code: 'user_not_found' },
  });
  expect(error).toBeInstanceOf(GraphQLError);
  expect(error.message).toBe('User does not exist');
  expect(error.extensions).toStrictEqual({ code: 'user_not_found' });
  expect(error.code).toBe('user_not_found');
  expect(error.ignorable).toBeUndefined();
});

test('ignorable', () => {
  const error = convertToCraryGraphQLError({ message: 'User does not exist', extensions: { ignorable: true } });
  expect(error).toBeInstanceOf(GraphQLError);
  expect(error.message).toBe('User does not exist');
  expect(error.extensions).toStrictEqual({ ignorable: true });
  expect(error.code).toBeUndefined();
  expect(error.ignorable).toBe(true);
});
