import type { GraphQLResolveInfo } from 'graphql';
import { buildSchema, graphql, versionInfo } from 'graphql';
import { expect, test } from 'vitest';
import { getFieldString } from '../../src/index.js';

const schema = buildSchema(`
type NestedType {
  x: String
  e: NestedType
}

enum RGB {
  RED
  GREEN
  BLUE
}

input NestedInput {
  g: RGB
  h: Boolean
}

type SomeType {
  a(y: String, z: NestedInput): String
  b(k: [Int]): String
  c: String
  d: String
  e: NestedType
}

type Query {
  scalarField: String
  someType: SomeType
}
`);

async function getInfo(query: string, variables: { [key: string]: any } | undefined) {
  let info!: GraphQLResolveInfo;
  await graphql({
    schema,
    source: query,
    rootValue: {
      scalarField: (args: any, context: any, _info: GraphQLResolveInfo) => {
        info = _info;
        return 'str';
      },
      someType: (args: any, context: any, _info: GraphQLResolveInfo) => {
        info = _info;
        return { a: 1, b: 2, c: 3, d: 4, e: { x: 'str' } };
      },
    },
    contextValue: {},
    variableValues: variables,
  });
  return info;
}

async function check(query: string, expected: string, variables: { [key: string]: any } | undefined) {
  const info = await getInfo(query, variables);
  const actual = getFieldString(info);
  expect(actual).toStrictEqual(expected);
}

test('basic query', async () => {
  await check('{ someType { a b } }', 'a b', undefined);
});

test('get fields on scalar field', async () => {
  await check('{ scalarField }', '', undefined);
});

test('argument', async () => {
  await check(
    `
    {
      someType {
        a(y: "text", z: { g: RED, h: false })
        b(k: [1, null, 3])
      }
    }
  `,
    versionInfo.major >= 17
      ? 'a(y: "text", z: { g: RED, h: false }) b(k: [1, null, 3])'
      : 'a(y: "text", z: {g: RED, h: false}) b(k: [1, null, 3])',
    undefined,
  );
});

test('argument (with variables)', async () => {
  await check(
    `
    query($k: [Int], $y: String) {
      someType {
        a(y: $y)
        b(k: $k)
      }
    }
  `,
    'a(y: $y) b(k: $k)',
    { y: 'text', k: [1, null, 3] },
  );
});

test('fragment', async () => {
  await check(
    `
    fragment Frag on SomeType {
      a
    }
    { someType { ...Frag } }
    `,
    'a',
    undefined,
  );
});

test('inline fragment', async () => {
  await check(
    `
    { someType { ...on SomeType { a } } }
    `,
    '... on SomeType { a }',
    undefined,
  );
});

test('@include false', async () => {
  await check(
    `
    {
      someType {
        a
        b @include(if: false)
      }
    }
    `,
    'a',
    undefined,
  );
});

test('@include true', async () => {
  await check(
    `
    {
      someType {
        a
        b @include(if: true)
      }
    }
    `,
    'a b',
    undefined,
  );
});

test('@skip false', async () => {
  await check(
    `
    {
      someType {
        a
        b @skip(if: false)
      }
    }
    `,
    'a b',
    undefined,
  );
});

test('@skip true', async () => {
  await check(
    `
    {
      someType {
        a
        b @skip(if: true)
      }
    }
    `,
    'a',
    undefined,
  );
});

test('@include false @skip false', async () => {
  await check(
    `
    {
      someType {
        b @include(if: false) @skip(if: false)
      }
    }
    `,
    '',
    undefined,
  );
});

test('@include false @skip true', async () => {
  await check(
    `
    {
      someType {
        b @include(if: false) @skip(if: true)
      }
    }
    `,
    '',
    undefined,
  );
});

test('@include true @skip false', async () => {
  await check(
    `
    {
      someType {
        b @include(if: true) @skip(if: false)
      }
    }
    `,
    'b',
    undefined,
  );
});

test('@include true @skip true', async () => {
  await check(
    `
    {
      someType {
        b @include(if: true) @skip(if: true)
      }
    }
    `,
    '',
    undefined,
  );
});
test('@include variable false', async () => {
  await check(
    `
    query($test: Boolean!){
      someType {
        b @include(if: $test)
      }
    }
    `,
    '',
    { test: false },
  );
});

test('@skip variable true', async () => {
  await check(
    `
    query($test: Boolean!){
      someType {
        b @skip(if: $test)
      }
    }
    `,
    '',
    { test: true },
  );
});

test('nested fragments', async () => {
  await check(
    `
    {
      someType {
        ...L1
      }
    }
    fragment L1 on SomeType {
      a
      ...L2
    }
    fragment L2 on SomeType {
      b
    }
    `,
    'a b',
    undefined,
  );
});

test('works with nested types', async () => {
  await check(
    `
    {
      someType {
        a
        b
        e {
          x
        }
      }
    }
    `,
    'a b e { x }',
    undefined,
  );
});

test('works with doubly nested types', async () => {
  await check(
    `
    {
      someType {
        a
        b
        e {
          e {
            x
          }
        }
      }
    }
    `,
    'a b e { e { x } }',
    undefined,
  );
});

test('works with nested types and fragments', async () => {
  await check(
    `
    {
      someType {
        a
        b
        e {
          ...F1
        }
      }
    }
    fragment F1 on NestedType {
      x
    }
    `,
    'a b e { x }',
    undefined,
  );
});

test('works with nested types and inline fragments', async () => {
  await check(
    `
    {
      someType {
        a
        b
        e {
          ... on NestedType {
            x
          }
        }
      }
    }
    `,
    'a b e { ... on NestedType { x } }',
    undefined,
  );
});

test('works with super duper nested types', async () => {
  await check(
    `
    {
      someType {
        a
        b
        e {
          e {
            e {
              e {
                e {
                  x
                }
              }
            }
          }
        }
      }
    }
    `,
    'a b e { e { e { e { e { x } } } } }',
    undefined,
  );
});
