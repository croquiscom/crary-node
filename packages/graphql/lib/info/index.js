import { addArgumentToInfo } from './addArgumentToInfo.js';
export { addArgumentToInfo };
import { addFieldToInfo } from './addFieldToInfo.js';
export { addFieldToInfo };
import { conformInfoToSchema } from './conformInfoToSchema.js';
export { getFieldList, getFieldList1st } from './getFieldList.js';
export { getFieldString } from './getFieldString.js';
export { conformInfoToSchema };
import { removeArgumentFromInfo } from './removeArgumentFromInfo.js';
export { removeArgumentFromInfo };
import { removeFieldFromInfo } from './removeFieldFromInfo.js';
export { removeFieldFromInfo };
export function wrapInfo(info) {
    return {
        ...info,
        addArgument(name, value, type, options) {
            return addArgumentToInfo(this, name, value, type, options);
        },
        addField(name, options) {
            return addFieldToInfo(this, name, options);
        },
        removeField(name, options) {
            return removeFieldFromInfo(this, name, options);
        },
        removeArgument(name) {
            return removeArgumentFromInfo(this, name);
        },
        conformToSchema(schema) {
            return conformInfoToSchema(this, schema);
        },
    };
}
