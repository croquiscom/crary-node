import type { DocumentNode, GraphQLResolveInfo } from 'graphql';
import { buildSchema, GraphQLInt, graphql, Kind, print } from 'graphql';
import { expect, test } from 'vitest';
import { hookResolverAddArgument } from '../../src/index.js';

const schema = buildSchema(`
type Product {
  id: Int
  name: String
}

type Query {
  getProducts(text: String): [Product!]!
}
`);

test('hook', async () => {
  let called = false;
  const originalResolve = (source: any, args: any, context: any, info: GraphQLResolveInfo) => {
    expect(called).toBe(false);
    expect(structuredClone(args)).toStrictEqual({ text: 'my' });
    const document: DocumentNode = {
      definitions: [info.operation],
      kind: Kind.DOCUMENT,
    };
    const expected = 'query ($text: String, $_c_limit: Int) { getProducts(text: $text, limit: $_c_limit) { id name } }';
    expect(print(document).replace(/\s+/g, ' ').trim()).toStrictEqual(expected);
    called = true;
    return [];
  };
  schema.getQueryType()!.getFields().getProducts.resolve = originalResolve;
  hookResolverAddArgument(schema.getQueryType()!.getFields().getProducts, 'limit', 5, GraphQLInt);
  const query = 'query($text: String) { getProducts(text: $text) { id name } }';
  const result = await graphql({ schema, source: query, variableValues: { text: 'my' } });
  expect(structuredClone(result)).toStrictEqual({ data: { getProducts: [] } });
  expect(called).toBe(true);
});
