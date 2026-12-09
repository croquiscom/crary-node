import type { DocumentNode, GraphQLResolveInfo } from 'graphql';
import { buildSchema, GraphQLInt, graphql, Kind, print } from 'graphql';
import { describe, expect, it } from 'vitest';
import { hookResolver } from '../..';

const schema = buildSchema(`
type Product {
  id: Int
  name: String
}

type Query {
  getProducts(text: String): [Product!]!
}
`);

describe('hookResolver', () => {
  it('hook', async () => {
    let called = false;
    const originalResolve = (source: any, args: any, context: any, info: GraphQLResolveInfo) => {
      expect(called).to.eql(false);
      expect(args).to.eql({ text: 'my' });
      const document: DocumentNode = {
        definitions: [info.operation],
        kind: Kind.DOCUMENT,
      };
      const expected = 'query ($_c_limit: Int) { getProducts(limit: $_c_limit) { id name } }';
      expect(print(document).replace(/\s+/g, ' ').trim()).to.eql(expected);
      called = true;
      return [];
    };
    schema.getQueryType()!.getFields().getProducts.resolve = originalResolve;
    hookResolver(schema.getQueryType()!.getFields().getProducts, (source, args, context, info, resolve) => {
      info = info.addArgument('limit', 5, GraphQLInt).removeArgument('text');
      return resolve(source, args, context, info);
    });
    const query = 'query($text: String) { getProducts(text: $text) { id name } }';
    const result = await graphql({ schema, source: query, variableValues: { text: 'my' } });
    expect(result).to.eql({ data: { getProducts: [] } });
    expect(called).to.eql(true);
  });
});
