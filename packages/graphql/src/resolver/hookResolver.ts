import type { GraphQLField, GraphQLFieldResolver, GraphQLResolveInfo } from 'graphql';
import { defaultFieldResolver } from 'graphql';
import { type IGraphQLResolveInfoMethods, wrapInfo } from '../info/index.js';

type ResolverHookFunction = (
  source: any,
  args: { [argName: string]: any },
  context: any,
  info: GraphQLResolveInfo & IGraphQLResolveInfoMethods,
  resolve: GraphQLFieldResolver<any, any>,
) => any | Promise<any>;

export function hookResolver(field: GraphQLField<any, any>, fn: ResolverHookFunction) {
  const { resolve = defaultFieldResolver } = field;
  field.resolve = (source, args, context, info) => {
    return fn(source, args, context, wrapInfo(info), resolve);
  };
}
