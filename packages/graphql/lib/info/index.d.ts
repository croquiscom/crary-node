import type { GraphQLInputType, GraphQLResolveInfo, GraphQLSchema } from 'graphql';
import { addArgumentToInfo, type IAddArgumentToInfoOptions } from './addArgumentToInfo.js';
export { addArgumentToInfo };
import { addFieldToInfo, type IAddFieldToInfoOptions } from './addFieldToInfo.js';
export { addFieldToInfo };
import { conformInfoToSchema } from './conformInfoToSchema.js';
export { getFieldList, getFieldList1st } from './getFieldList.js';
export { getFieldString } from './getFieldString.js';
export { conformInfoToSchema };
import { removeArgumentFromInfo } from './removeArgumentFromInfo.js';
export { removeArgumentFromInfo };
import { type IRemoveFieldFromInfoOptions, removeFieldFromInfo } from './removeFieldFromInfo.js';
export { removeFieldFromInfo };
export interface IGraphQLResolveInfoMethods {
    addArgument(name: string, value: any, type: GraphQLInputType, options?: IAddArgumentToInfoOptions): this;
    addField(name: string, options?: IAddFieldToInfoOptions): this;
    removeField(name: string, options?: IRemoveFieldFromInfoOptions): this;
    removeArgument(name: string): this;
    conformToSchema(schema: GraphQLSchema): this;
}
export declare function wrapInfo<T extends GraphQLResolveInfo = GraphQLResolveInfo>(info: T): T & IGraphQLResolveInfoMethods;
