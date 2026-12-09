import { GraphQLBoolean, GraphQLInt, GraphQLObjectType, GraphQLSchema, graphql } from 'graphql';
import { describe, expect, test } from 'vitest';
import { CrJson } from '../../src/index.js';

describe('serialize', () => {
  test('number', async () => {
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            resolve: () => 152.73,
            type: CrJson,
          },
        },
        name: 'Query',
      }),
    });
    const result = await graphql({ schema, source: '{ query }' });
    expect(structuredClone(result.data)).toStrictEqual({ query: 152.73 });
    expect(result).not.toHaveProperty('errors');
  });

  test('string', async () => {
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            resolve: () => 'hello',
            type: CrJson,
          },
        },
        name: 'Query',
      }),
    });
    const result = await graphql({ schema, source: '{ query }' });
    expect(structuredClone(result.data)).toStrictEqual({ query: 'hello' });
    expect(result).not.toHaveProperty('errors');
  });

  test('object', async () => {
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            resolve: () => ({ foo: 59.12, bar: 'hello', doe: null }),
            type: CrJson,
          },
        },
        name: 'Query',
      }),
    });
    const result = await graphql({ schema, source: '{ query }' });
    expect(structuredClone(result.data)).toStrictEqual({ query: { foo: 59.12, bar: 'hello', doe: null } });
    expect(result).not.toHaveProperty('errors');
  });
});

describe('parseValue', () => {
  test('number', async () => {
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrJson,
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
      source: 'query($input: CrJson) { query(input: $input) }',
      variableValues: {
        input: 152.73,
      },
    });
    expect(structuredClone(result.data)).toStrictEqual({ query: true });
    expect(result).not.toHaveProperty('errors');
    expect(value).toBe(152.73);
  });

  test('string', async () => {
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrJson,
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
      source: 'query($input: CrJson) { query(input: $input) }',
      variableValues: {
        input: 'hello',
      },
    });
    expect(structuredClone(result.data)).toStrictEqual({ query: true });
    expect(result).not.toHaveProperty('errors');
    expect(value).toBe('hello');
  });

  test('object', async () => {
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrJson,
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
      source: 'query($input: CrJson) { query(input: $input) }',
      variableValues: {
        input: { foo: 59.12, bar: 'hello', doe: null },
      },
    });
    expect(structuredClone(result.data)).toStrictEqual({ query: true });
    expect(result).not.toHaveProperty('errors');
    expect(value).toStrictEqual({ foo: 59.12, bar: 'hello', doe: null });
  });
});

describe('parseLiteral', () => {
  test('int', async () => {
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrJson,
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
          query(input: 152)
        }
      `,
    });
    expect(structuredClone(result.data)).toStrictEqual({ query: true });
    expect(result).not.toHaveProperty('errors');
    expect(value).toBe(152);
  });

  test('float', async () => {
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrJson,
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
          query(input: 152.73)
        }
      `,
    });
    expect(structuredClone(result.data)).toStrictEqual({ query: true });
    expect(result).not.toHaveProperty('errors');
    expect(value).toBe(152.73);
  });

  test('string', async () => {
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrJson,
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
          query(input: "hello")
        }
      `,
    });
    expect(structuredClone(result.data)).toStrictEqual({ query: true });
    expect(result).not.toHaveProperty('errors');
    expect(value).toBe('hello');
  });

  test('null', async () => {
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrJson,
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
          query(input: null)
        }
      `,
    });
    expect(structuredClone(result.data)).toStrictEqual({ query: true });
    expect(result).not.toHaveProperty('errors');
    expect(value).toBe(null);
  });

  test('boolean', async () => {
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrJson,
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
          query(input: true)
        }
      `,
    });
    expect(structuredClone(result.data)).toStrictEqual({ query: true });
    expect(result).not.toHaveProperty('errors');
    expect(value).toBe(true);
  });

  test('enum', async () => {
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrJson,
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
          query(input: ACCEPT)
        }
      `,
    });
    expect(result.data).toStrictEqual(undefined);
    const msg = 'Do not support EnumValue type';
    expect(result.errors![0].message).toStrictEqual(msg);
    expect(value).toStrictEqual(undefined);
  });

  test('complicate', async () => {
    let value;
    const schema = new GraphQLSchema({
      query: new GraphQLObjectType({
        fields: {
          query: {
            args: {
              input: {
                type: CrJson,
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
      types: [GraphQLInt],
    });
    const result = await graphql({
      schema,
      source: `
        query($var: Int) {
          query(
            input: {
              string: "string"
              int: 152
              float: 152.73
              true: true
              false: false
              null: null
              var: $var
              nested: { string: "string", float: 152.73, var: $var }
              list: ["string", null, $var, true, 152.73]
            }
          )
        }
      `,
      variableValues: { var: 59 },
    });
    expect(structuredClone(result.data)).toStrictEqual({ query: true });
    expect(result).not.toHaveProperty('errors');
    expect(value).toStrictEqual({
      false: false,
      float: 152.73,
      int: 152,
      list: ['string', null, 59, true, 152.73],
      nested: {
        float: 152.73,
        string: 'string',
        var: 59,
      },
      null: null,
      string: 'string',
      true: true,
      var: 59,
    });
  });
});
