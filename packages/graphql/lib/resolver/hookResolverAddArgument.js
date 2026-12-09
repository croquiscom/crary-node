import { defaultFieldResolver } from 'graphql';
import { addArgumentToInfo } from '../info/index.js';
export function hookResolverAddArgument(field, name, value, type, options) {
    const { resolve = defaultFieldResolver } = field;
    field.resolve = (source, args, context, info) => {
        info = addArgumentToInfo(info, name, value, type, options);
        return resolve(source, args, context, info);
    };
}
