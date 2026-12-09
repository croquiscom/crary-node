import { stitchSchemas } from '@graphql-tools/stitch';
import { buildSchema, graphql } from 'graphql';
import { expect, test } from 'vitest';
import { conformInfoToSchema, getFieldString, wrapInfo } from '../../src/index.js';

const product_schema = buildSchema(`
type Product {
  id: Int!
  name: String!
  price: Int!
}

type Query {
  product(id: Int!): Product
}
`);

const order_schema = buildSchema(`
type Order {
  id: Int!
  product_id: Int!
}

type Query {
  order(id: Int!): Order
}
`);

const user_schema = buildSchema(`
type User {
  id: Int!
  order_id: Int!
}

type Query {
  user(id: Int!): User
}
`);

test('omit unknown field', async () => {
  let user_called = false;
  let order_called = false;
  let product_called = false;
  const merged_schema = stitchSchemas({
    resolvers: {
      Order: {
        product: {
          resolve(source, args, context, info) {
            expect(product_called).toBe(false);
            product_called = true;
            expect(getFieldString(info)).toBe('name price');
            return {
              name: 'Product',
              price: 100,
            };
          },
        },
      },
      Query: {
        user: {
          resolve(source, args, context, info) {
            expect(user_called).toBe(false);
            user_called = true;
            expect(getFieldString(info)).toBe('id order_id order { product_id product { name price } }');
            return {
              id: 1,
              order_id: 2,
            };
          },
        },
      },
      User: {
        order: {
          resolve(source, args, context, info) {
            expect(order_called).toBe(false);
            order_called = true;
            expect(getFieldString(info)).toBe('product_id product { name price }');
            const conformed = conformInfoToSchema(info, order_schema);
            expect(getFieldString(conformed)).toBe('product_id');
            return {
              product_id: 3,
            };
          },
        },
      },
    },
    subschemas: [product_schema, order_schema, user_schema],
    typeDefs: `
      extend type Order {
        product: Product!
      }
      extend type User {
        order: Order!
      }`,
  });
  const query = '{ user(id: 1) { id order_id order { product_id product { name price } } } }';
  const result = await graphql({
    schema: merged_schema,
    source: query,
    rootValue: {},
    contextValue: {},
    variableValues: {},
  });
  expect(structuredClone(result)).toStrictEqual({
    data: {
      user: {
        id: 1,
        order: {
          product: {
            name: 'Product',
            price: 100,
          },
          product_id: 3,
        },
        order_id: 2,
      },
    },
  });
  expect(user_called).toBe(true);
  expect(order_called).toBe(true);
  expect(product_called).toBe(true);
});

test('process fragment', async () => {
  let user_called = false;
  let order_called = false;
  let product_called = false;
  const merged_schema = stitchSchemas({
    resolvers: {
      Order: {
        product: {
          selectionSet: '{ product_id }',
          resolve(source, args, context, info) {
            expect(product_called).toBe(false);
            product_called = true;
            expect(getFieldString(info)).toBe('name price');
            return {
              name: 'Product',
              price: 100,
            };
          },
        },
      },
      Query: {
        user: {
          resolve(source, args, context, info) {
            expect(user_called).toBe(false);
            user_called = true;
            expect(getFieldString(info)).toBe('order { product { name price } }');
            return {
              id: 1,
              order_id: 2,
            };
          },
        },
      },
      User: {
        order: {
          resolve(source, args, context, info) {
            expect(order_called).toBe(false);
            order_called = true;
            expect(getFieldString(info)).toBe('product { name price }');
            const conformed = conformInfoToSchema(info, order_schema);
            expect(getFieldString(conformed)).toBe('product_id');
            return {
              product_id: 3,
            };
          },
        },
      },
    },
    subschemas: [product_schema, order_schema, user_schema],
    typeDefs: `
      extend type Order {
        product: Product!
      }
      extend type User {
        order: Order!
      }`,
  });
  const query = '{ user(id: 1) { order { product { name price } } } }';
  const result = await graphql({
    schema: merged_schema,
    source: query,
    rootValue: {},
    contextValue: {},
    variableValues: {},
  });
  expect(structuredClone(result)).toStrictEqual({
    data: {
      user: {
        order: {
          product: {
            name: 'Product',
            price: 100,
          },
        },
      },
    },
  });
  expect(user_called).toBe(true);
  expect(order_called).toBe(true);
  expect(product_called).toBe(true);
});

test('process fragment with other field name', async () => {
  let user_called = false;
  let order_called = false;
  let product_called = false;
  const merged_schema = stitchSchemas({
    resolvers: {
      Order: {
        product: {
          selectionSet: '{ product_id }',
          resolve(source, args, context, info) {
            expect(product_called).toBe(false);
            product_called = true;
            expect(getFieldString(info)).toBe('name price');
            return {
              name: 'Product',
              price: 100,
            };
          },
        },
      },
      Query: {
        user: {
          resolve(source, args, context, info) {
            expect(user_called).toBe(false);
            user_called = true;
            expect(getFieldString(info)).toBe('my_order { product { name price } }');
            return {
              id: 1,
              order_id: 2,
            };
          },
        },
      },
      User: {
        my_order: {
          resolve(source, args, context, info) {
            expect(order_called).toBe(false);
            order_called = true;
            expect(getFieldString(info)).toBe('product { name price }');
            const conformed = conformInfoToSchema(info, order_schema, 'order');
            expect(getFieldString(conformed)).toBe('product_id');
            return {
              product_id: 3,
            };
          },
        },
      },
    },
    subschemas: [product_schema, order_schema, user_schema],
    typeDefs: `
      extend type Order {
        product: Product!
      }
      extend type User {
        my_order: Order!
      }`,
  });
  const query = '{ user(id: 1) { my_order { product { name price } } } }';
  const result = await graphql({
    schema: merged_schema,
    source: query,
    rootValue: {},
    contextValue: {},
    variableValues: {},
  });
  expect(structuredClone(result)).toStrictEqual({
    data: {
      user: {
        my_order: {
          product: {
            name: 'Product',
            price: 100,
          },
        },
      },
    },
  });
  expect(user_called).toBe(true);
  expect(order_called).toBe(true);
  expect(product_called).toBe(true);
});

test('wrap', async () => {
  let user_called = false;
  let order_called = false;
  let product_called = false;
  const merged_schema = stitchSchemas({
    resolvers: {
      Order: {
        product: {
          resolve(source, args, context, info) {
            expect(product_called).toBe(false);
            product_called = true;
            expect(getFieldString(info)).toBe('name price');
            return {
              name: 'Product',
              price: 100,
            };
          },
        },
      },
      Query: {
        user: {
          resolve(source, args, context, info) {
            expect(user_called).toBe(false);
            user_called = true;
            expect(getFieldString(info)).toBe('id order_id order { product_id product { name price } }');
            return {
              id: 1,
              order_id: 2,
            };
          },
        },
      },
      User: {
        order: {
          resolve(source, args, context, info) {
            expect(order_called).toBe(false);
            order_called = true;
            expect(getFieldString(info)).toBe('product_id product { name price }');
            const conformed = wrapInfo(info).conformToSchema(order_schema);
            expect(getFieldString(conformed)).toBe('product_id');
            return {
              product_id: 3,
            };
          },
        },
      },
    },
    subschemas: [product_schema, order_schema, user_schema],
    typeDefs: `
      extend type Order {
        product: Product!
      }
      extend type User {
        order: Order!
      }`,
  });
  const query = '{ user(id: 1) { id order_id order { product_id product { name price } } } }';
  const result = await graphql({
    schema: merged_schema,
    source: query,
    rootValue: {},
    contextValue: {},
    variableValues: {},
  });
  expect(structuredClone(result)).toStrictEqual({
    data: {
      user: {
        id: 1,
        order: {
          product: {
            name: 'Product',
            price: 100,
          },
          product_id: 3,
        },
        order_id: 2,
      },
    },
  });
  expect(user_called).toBe(true);
  expect(order_called).toBe(true);
  expect(product_called).toBe(true);
});
