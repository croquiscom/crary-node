import type { DocumentNode, GraphQLResolveInfo } from 'graphql';
import { buildSchema, graphql, Kind, print } from 'graphql';
import { expect, test } from 'vitest';
import { addFieldToInfo, getFieldString, wrapInfo } from '../../src/index.js';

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

test('add', async () => {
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
  expect(print(document).replace(/\s+/g, ' ').trim()).toStrictEqual(expected);
  expect(getFieldString(newInfo)).toBe('name id');
});

test('already exist', async () => {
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
  expect(print(document).replace(/\s+/g, ' ').trim()).toStrictEqual(expected);
});

test('add in path', async () => {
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
  expect(print(document).replace(/\s+/g, ' ').trim()).toStrictEqual(expected);
});

test('add in path when path does not exist', async () => {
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
  expect(print(document).replace(/\s+/g, ' ').trim()).toStrictEqual(expected);
});

test('wrap', async () => {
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
  expect(print(document).replace(/\s+/g, ' ').trim()).toStrictEqual(expected);
});
