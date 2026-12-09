import { parse, print } from 'graphql';
import { expect, test } from 'vitest';
import { replaceOperationName } from '../../src/index.js';

test('default', () => {
  const run = (query: string) => print(replaceOperationName(parse(query), 'NewOp'));
  expect(run('query MyOp { some_model { id } another_model { id } }')).toStrictEqual(
    'query NewOp {\n  some_model {\n    id\n  }\n  another_model {\n    id\n  }\n}',
  );
  expect(run('{ some_model { id } another_model { id } }')).toStrictEqual(
    'query NewOp {\n  some_model {\n    id\n  }\n  another_model {\n    id\n  }\n}',
  );
  expect(run('mutation ($id: ID) { some_model(id: $id) { id } another_model { id } }')).toStrictEqual(
    'mutation NewOp($id: ID) {\n  some_model(id: $id) {\n    id\n  }\n  another_model {\n    id\n  }\n}',
  );
});
