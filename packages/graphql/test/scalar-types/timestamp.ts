import { GraphQLBoolean, GraphQLObjectType, GraphQLSchema, graphql, versionInfo } from 'graphql';
import { describe, expect, test } from 'vitest';
import { CrTimestamp } from '../../src/index.js';

describe('serialize', () => {
  test('valid date', async () => {
    const date = new Date(2018, 9, 12, 5, 20);
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            resolve: () => date,
            type: CrTimestamp,
          },
        },
        name: 'Query',
      }),
    });
    const result = await graphql({ schema, source: '{ query }' });
    expect(structuredClone(result.data)).toStrictEqual({ query: date.getTime() });
    expect(result).not.toHaveProperty('errors');
  });

  test('invalid date', async () => {
    const date = new Date('a');
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            resolve: () => date,
            type: CrTimestamp,
          },
        },
        name: 'Query',
      }),
    });
    const result = await graphql({ schema, source: '{ query }' });
    expect(structuredClone(result.data)).toStrictEqual({ query: null });
    expect(result.errors![0].message).toBe('Value is not a valid Date');
  });

  test('timestamp is valid', async () => {
    const date = new Date(2018, 9, 12, 5, 20);
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            resolve: () => date.getTime(),
            type: CrTimestamp,
          },
        },
        name: 'Query',
      }),
    });
    const result = await graphql({ schema, source: '{ query }' });
    expect(structuredClone(result.data)).toStrictEqual({ query: date.getTime() });
    expect(result).not.toHaveProperty('errors');
  });
});

describe('parseValue', () => {
  test('valid date', async () => {
    const date = new Date(2018, 9, 12, 5, 20);
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrTimestamp,
              },
            },
            resolve: (_, { input }) => {
              value = input;
              return true;
            },
            type: GraphQLBoolean,
          },
        },
        name: 'Query',
      }),
    });
    const result = await graphql({
      schema,
      source: 'query($input: CrTimestamp) { query(input: $input) }',
      variableValues: {
        input: date.getTime(),
      },
    });
    expect(structuredClone(result.data)).toStrictEqual({ query: true });
    expect(result).not.toHaveProperty('errors');
    expect(value).toBeInstanceOf(Date);
    expect(value).toStrictEqual(date);
  });

  test('invalid date - date string', async () => {
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrTimestamp,
              },
            },
            resolve: (_, { input }) => {
              value = input;
              return true;
            },
            type: GraphQLBoolean,
          },
        },
        name: 'Query',
      }),
    });
    const result = await graphql({
      schema,
      source: 'query($input: CrTimestamp) { query(input: $input) }',
      variableValues: {
        input: new Date('2021-01-15T04:20Z').toISOString(),
      },
    });
    expect(result.data).toStrictEqual(undefined);
    const msg =
      versionInfo.major >= 17
        ? 'Variable "$input" has invalid value: Expected value of type "CrTimestamp", but encountered error "Value is not a valid timestamp: 2021-01-15T04:20:00.000Z"; found: "2021-01-15T04:20:00.000Z".'
        : 'Variable "$input" got invalid value "2021-01-15T04:20:00.000Z"; Expected type "CrTimestamp". Value is not a valid timestamp: 2021-01-15T04:20:00.000Z';
    expect(result.errors![0].message).toStrictEqual(msg);
    expect(value).toStrictEqual(undefined);
  });

  test('invalid date - normal string', async () => {
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrTimestamp,
              },
            },
            resolve: (_, { input }) => {
              value = input;
              return true;
            },
            type: GraphQLBoolean,
          },
        },
        name: 'Query',
      }),
    });
    const result = await graphql({
      schema,
      source: 'query($input: CrTimestamp) { query(input: $input) }',
      variableValues: {
        input: 'a',
      },
    });
    expect(result.data).toStrictEqual(undefined);
    const msg =
      versionInfo.major >= 17
        ? 'Variable "$input" has invalid value: Expected value of type "CrTimestamp", but encountered error "Value is not a valid timestamp: a"; found: "a".'
        : 'Variable "$input" got invalid value "a"; Expected type "CrTimestamp". Value is not a valid timestamp: a';
    expect(result.errors![0].message).toStrictEqual(msg);
    expect(value).toStrictEqual(undefined);
  });
});

describe('parseLiteral', () => {
  test('valid timestamp', async () => {
    const date = new Date(2018, 9, 12, 5, 20);
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrTimestamp,
              },
            },
            resolve: (_, { input }) => {
              value = input;
              return true;
            },
            type: GraphQLBoolean,
          },
        },
        name: 'Query',
      }),
    });
    const result = await graphql({ schema, source: `{ query(input: ${date.getTime()}) }` });
    expect(structuredClone(result.data)).toStrictEqual({ query: true });
    expect(result).not.toHaveProperty('errors');
    expect(value).toBeInstanceOf(Date);
    expect(value).toStrictEqual(date);
  });

  test('invalid date - enum', async () => {
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrTimestamp,
              },
            },
            resolve: (_, { input }) => {
              value = input;
              return true;
            },
            type: GraphQLBoolean,
          },
        },
        name: 'Query',
      }),
    });
    const result = await graphql({
      schema,
      source: `
        {
          query(input: a)
        }
      `,
    });
    expect(result.data).toStrictEqual(undefined);
    const msg = 'Can only parse numbers but got a: EnumValue';
    expect(result.errors![0].message).toStrictEqual(msg);
    expect(value).toStrictEqual(undefined);
  });

  test('invalid date - string', async () => {
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrTimestamp,
              },
            },
            resolve: (_, { input }) => {
              value = input;
              return true;
            },
            type: GraphQLBoolean,
          },
        },
        name: 'Query',
      }),
    });
    const result = await graphql({
      schema,
      source: `
        {
          query(input: "2021-01-15T04:20Z")
        }
      `,
    });
    expect(result.data).toStrictEqual(undefined);
    const msg = 'Can only parse numbers but got a: StringValue';
    expect(result.errors![0].message).toStrictEqual(msg);
    expect(value).toStrictEqual(undefined);
  });
});
