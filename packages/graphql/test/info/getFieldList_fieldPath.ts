import type { GraphQLResolveInfo } from 'graphql';
import { buildSchema, graphql } from 'graphql';
import { expect, test } from 'vitest';
import { getFieldList } from '../../src/index.js';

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
  b: String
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

async function check(
  query: string,
  expected: string[],
  variables: { [key: string]: any } | undefined,
  fieldName: string | string[],
) {
  const info = await getInfo(query, variables);
  const actual = getFieldList(info, fieldName);
  await graphql({ schema, source: query, variableValues: variables });
  expect(actual).toStrictEqual(expected);
}

test('basic query', async () => {
  await check('{ someType { a b e { x } } }', ['x'], undefined, 'e');
});

test('get fields on scalar field', async () => {
  await check('{ scalarField }', [], undefined, 'e');
});

test('fragment', async () => {
  await check(
    `
    fragment Frag on SomeType {
      a
      e { x }
    }
    { someType { ...Frag } }
    `,
    ['x'],
    undefined,
    'e',
  );
});

test('inline fragment', async () => {
  await check(
    `
    { someType { ...on SomeType { a e { x } } } }
    `,
    ['x'],
    undefined,
    'e',
  );
});

test('@include false', async () => {
  await check(
    `
    {
      someType {
        a
        e {
          x @include(if: false)
        }
      }
    }
    `,
    [],
    undefined,
    'e',
  );
});

test('@include true', async () => {
  await check(
    `
    {
      someType {
        a
        e {
          x @include(if: true)
        }
      }
    }
    `,
    ['x'],
    undefined,
    'e',
  );
});

test('@skip false', async () => {
  await check(
    `
    {
      someType {
        a
        e {
          x @skip(if: false)
        }
      }
    }
    `,
    ['x'],
    undefined,
    'e',
  );
});

test('@skip true', async () => {
  await check(
    `
    {
      someType {
        a
        e {
          x @skip(if: true)
        }
      }
    }
    `,
    [],
    undefined,
    'e',
  );
});

test('@include variable false', async () => {
  await check(
    `
    query($test: Boolean!){
      someType {
        e {
          x @include(if: $test)
        }
      }
    }
    `,
    [],
    { test: false },
    'e',
  );
});

test('@skip variable true', async () => {
  await check(
    `
    query($test: Boolean!){
      someType {
        e {
          x @skip(if: $test)
        }
      }
    }
    `,
    [],
    { test: true },
    'e',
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
      e {
        x
      }
    }
    `,
    ['x'],
    undefined,
    'e',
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
          e {
            x
          }
          x
        }
      }
    }
    `,
    ['e.x', 'x'],
    undefined,
    'e',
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
            e {
              x
            }
          }
          x
        }
      }
    }
    `,
    ['e.e.x', 'x'],
    undefined,
    'e',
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
    ['e.e.e.e.x'],
    undefined,
    'e',
  );
});

test('works with length-1 array input', () =>
  check(
    `{
  someType {
    e {
      e {
        e {
          e {
            e {
              x
            }
          }
          x
        }
      }
      x
    }
  }
}`,
    ['e.e.e.e.x', 'e.e.x', 'x'],
    undefined,
    ['e'],
  ));

test('works with length-2 array input', () =>
  check(
    `{
  someType {
    e {
      e {
        e {
          e {
            e {
              x
            }
          }
          x
        }
      }
      x
    }
  }
}`,
    ['e.e.e.x', 'e.x'],
    undefined,
    ['e', 'e'],
  ));

test('works with length-3 array input', () =>
  check(
    `{
  someType {
    e {
      e {
        e {
          e {
            e {
              x
            }
          }
          x
        }
      }
      x
    }
  }
}`,
    ['e.e.x', 'x'],
    undefined,
    ['e', 'e', 'e'],
  ));
