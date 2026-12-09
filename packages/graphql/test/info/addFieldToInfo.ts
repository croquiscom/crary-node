import type { DocumentNode, GraphQLResolveInfo } from 'graphql';
import { buildSchema, graphql, Kind, print } from 'graphql';
import { describe, expect, it } from 'vitest';
import { addFieldToInfo, getFieldString, wrapInfo } from '../..';

const schema = buildSchema(`
type Supplier {
  id: Int
  name: String
}

type Product {
  id: Int
  name: String
  supplier: Supplier
}

type Query {
  getProducts(text: String): [Product!]!
}
`);

describe('addFieldToInfo', () => {
  it('add', async () => {
    let info!: GraphQLResolveInfo;
    await graphql({
      schema,
      source: 'query($text: String) { getProducts(text: $text) { name } }',
      rootValue: {
        getProducts: (args: any, context: any, _info: GraphQLResolveInfo) => {
          info = _info;
        },
      },
      contextValue: {},
      variableValues: { text: 'my' },
    });
    const newInfo = addFieldToInfo(info, 'id');
    const document: DocumentNode = {
      definitions: [newInfo.operation],
      kind: Kind.DOCUMENT,
    };
    const expected = 'query ($text: String) { getProducts(text: $text) { name id } }';
    expect(print(document).replace(/\s+/g, ' ').trim()).to.eql(expected);
    expect(getFieldString(newInfo)).to.eql('name id');
  });

  it('already exist', async () => {
    let info!: GraphQLResolveInfo;
    await graphql({
      schema,
      source: 'query($text: String) { getProducts(text: $text) { id name } }',
      rootValue: {
        getProducts: (args: any, context: any, _info: GraphQLResolveInfo) => {
          info = _info;
        },
      },
      contextValue: {},
      variableValues: { text: 'my' },
    });
    const newInfo = addFieldToInfo(info, 'id');
    const document: DocumentNode = {
      definitions: [newInfo.operation],
      kind: Kind.DOCUMENT,
    };
    const expected = 'query ($text: String) { getProducts(text: $text) { id name } }';
    expect(print(document).replace(/\s+/g, ' ').trim()).to.eql(expected);
  });

  it('add in path', async () => {
    let info!: GraphQLResolveInfo;
    await graphql({
      schema,
      source: 'query($text: String) { getProducts(text: $text) { name supplier { name } } }',
      rootValue: {
        getProducts: (args: any, context: any, _info: GraphQLResolveInfo) => {
          info = _info;
        },
      },
      contextValue: {},
      variableValues: { text: 'my' },
    });
    const newInfo = addFieldToInfo(addFieldToInfo(info, 'supplier'), 'id', { path: 'supplier' });
    const document: DocumentNode = {
      definitions: [newInfo.operation],
      kind: Kind.DOCUMENT,
    };
    const expected = 'query ($text: String) { getProducts(text: $text) { name supplier { name id } } }';
    expect(print(document).replace(/\s+/g, ' ').trim()).to.eql(expected);
  });

  it('add in path when path does not exist', async () => {
    let info!: GraphQLResolveInfo;
    await graphql({
      schema,
      source: 'query($text: String) { getProducts(text: $text) { name } }',
      rootValue: {
        getProducts: (args: any, context: any, _info: GraphQLResolveInfo) => {
          info = _info;
        },
      },
      contextValue: {},
      variableValues: { text: 'my' },
    });
    const newInfo = addFieldToInfo(addFieldToInfo(info, 'supplier'), 'id', { path: 'supplier' });
    const document: DocumentNode = {
      definitions: [newInfo.operation],
      kind: Kind.DOCUMENT,
    };
    const expected = 'query ($text: String) { getProducts(text: $text) { name supplier { id } } }';
    expect(print(document).replace(/\s+/g, ' ').trim()).to.eql(expected);
  });

  it('wrap', async () => {
    let info!: GraphQLResolveInfo;
    await graphql({
      schema,
      source: 'query($text: String) { getProducts(text: $text) { name } }',
      rootValue: {
        getProducts: (args: any, context: any, _info: GraphQLResolveInfo) => {
          info = _info;
        },
      },
      contextValue: {},
      variableValues: { text: 'my' },
    });
    const newInfo = wrapInfo(info).addField('id');
    const document: DocumentNode = {
      definitions: [newInfo.operation],
      kind: Kind.DOCUMENT,
    };
    const expected = 'query ($text: String) { getProducts(text: $text) { name id } }';
    expect(print(document).replace(/\s+/g, ' ').trim()).to.eql(expected);
  });
});
