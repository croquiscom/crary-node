import type { GraphQLField, GraphQLInputType } from 'graphql';
import { defaultFieldResolver } from 'graphql';
import { addArgumentToInfo } from '../info/index.js';

export function hookResolverAddArgument(
  field: GraphQLField<any, any>,
  name: string,
  value: any,
  type: GraphQLInputType,
  options?: { path?: string },
) {
  const { resolve = defaultFieldResolver } = field;
  field.resolve = (source, args, context, info) => {
    info = addArgumentToInfo(info, name, value, type, options);
    return resolve(source, args, context, info);
  };
}
