import { defaultFieldResolver } from 'graphql';
import { wrapInfo } from '../info/index.js';
export function hookResolver(field, fn) {
    const { resolve = defaultFieldResolver } = field;
    field.resolve = (source, args, context, info) => {
        return fn(source, args, context, wrapInfo(info), resolve);
    };
}
