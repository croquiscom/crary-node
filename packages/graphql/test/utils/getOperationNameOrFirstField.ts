import { parse } from 'graphql';
import { describe, expect, it } from 'vitest';
import { getOperationNameOrFirstField } from '../..';

describe('getOperationNameOrFirstField', () => {
  it('string', () => {
    expect(getOperationNameOrFirstField('query MyOp { some_model { id } another_model { id } }')).to.eql('MyOp');
    expect(getOperationNameOrFirstField('{ some_model { id } another_model { id } }')).to.eql('some_model');
  });

  it('DocumentNode', () => {
    expect(getOperationNameOrFirstField(parse('query MyOp { some_model { id } another_model { id } }'))).to.eql('MyOp');
    expect(getOperationNameOrFirstField(parse('{ some_model { id } another_model { id } }'))).to.eql('some_model');
  });

  it('ignore introspection field', () => {
    expect(getOperationNameOrFirstField('query MyOp { __typename some_model { id } another_model { id } }')).to.eql(
      'MyOp',
    );
    expect(getOperationNameOrFirstField('{ __typename some_model { id } another_model { id } }')).to.eql('some_model');
  });
});
