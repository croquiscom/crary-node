import { GraphQLBoolean, GraphQLEnumType, GraphQLFloat, GraphQLInt, GraphQLList, GraphQLNonNull, Kind } from 'graphql';
import { addVariableValue } from './common.js';
function valueToNode(value, type) {
    if (type instanceof GraphQLNonNull) {
        return valueToNode(value, type.ofType);
    }
    else if (type instanceof GraphQLList) {
        if (!Array.isArray(value)) {
            throw new Error('Value is not array');
        }
        return {
            kind: Kind.LIST,
            values: value.map((item) => valueToNode(item, type.ofType)),
        };
    }
    else {
        if (type === GraphQLInt) {
            return { kind: Kind.INT, value: String(value) };
        }
        else if (type === GraphQLFloat) {
            return { kind: Kind.FLOAT, value: String(value) };
        }
        else if (type === GraphQLBoolean) {
            return { kind: Kind.BOOLEAN, value: Boolean(value) };
        }
        else if (type instanceof GraphQLEnumType) {
            return { kind: Kind.ENUM, value: String(value) };
        }
        else {
            throw new Error(`unknow type: ${type.toString()}`);
        }
    }
}
function addArgumentToFieldNodeAsValue(fieldNode, path, name, value, type) {
    if (path.length === 0) {
        return {
            ...fieldNode,
            arguments: [
                ...(fieldNode.arguments || []),
                {
                    kind: Kind.ARGUMENT,
                    name: {
                        kind: Kind.NAME,
                        value: name,
                    },
                    value: valueToNode(value, type),
                },
            ],
        };
    }
    if (!fieldNode.selectionSet) {
        return fieldNode;
    }
    const selections = fieldNode.selectionSet.selections.map((selection) => {
        if (selection.kind === 'Field' && selection.name.value === path[0]) {
            return addArgumentToFieldNodeAsValue(selection, path.slice(1), name, value, type);
        }
        return selection;
    });
    return {
        ...fieldNode,
        selectionSet: {
            ...fieldNode.selectionSet,
            selections,
        },
    };
}
function typeToAst(type) {
    if (type instanceof GraphQLNonNull) {
        const innerType = typeToAst(type.ofType);
        if (innerType.kind === Kind.LIST_TYPE || innerType.kind === Kind.NAMED_TYPE) {
            return {
                kind: Kind.NON_NULL_TYPE,
                type: innerType,
            };
        }
        else {
            throw new Error('Incorrect inner non-null type');
        }
    }
    else if (type instanceof GraphQLList) {
        return {
            kind: Kind.LIST_TYPE,
            type: typeToAst(type.ofType),
        };
    }
    else {
        return {
            kind: Kind.NAMED_TYPE,
            name: {
                kind: Kind.NAME,
                value: type.toString(),
            },
        };
    }
}
function addArgumentToFieldNode(fieldNode, path, name, variable_name) {
    if (path.length === 0) {
        return {
            ...fieldNode,
            arguments: [
                ...(fieldNode.arguments || []),
                {
                    kind: Kind.ARGUMENT,
                    name: {
                        kind: Kind.NAME,
                        value: name,
                    },
                    value: {
                        kind: Kind.VARIABLE,
                        name: {
                            kind: Kind.NAME,
                            value: variable_name,
                        },
                    },
                },
            ],
        };
    }
    if (!fieldNode.selectionSet) {
        return fieldNode;
    }
    const selections = fieldNode.selectionSet.selections.map((selection) => {
        if (selection.kind === 'Field' && selection.name.value === path[0]) {
            return addArgumentToFieldNode(selection, path.slice(1), name, variable_name);
        }
        return selection;
    });
    return {
        ...fieldNode,
        selectionSet: {
            ...fieldNode.selectionSet,
            selections,
        },
    };
}
export function addArgumentToInfo(info, name, value, type, options = {}) {
    if (options.as_value) {
        const path = options.path ? options.path.split('.') : [];
        const fieldNode = addArgumentToFieldNodeAsValue(info.fieldNodes[0], path, name, value, type);
        return {
            ...info,
            fieldNodes: [fieldNode],
            operation: {
                ...info.operation,
                selectionSet: {
                    kind: Kind.SELECTION_SET,
                    selections: [fieldNode],
                },
            },
        };
    }
    else {
        const variable_name = `_c_${name}`;
        const variableDefinitions = [
            ...(info.operation.variableDefinitions || []),
            {
                kind: Kind.VARIABLE_DEFINITION,
                type: typeToAst(type),
                variable: {
                    kind: Kind.VARIABLE,
                    name: {
                        kind: Kind.NAME,
                        value: variable_name,
                    },
                },
            },
        ];
        const path = options.path ? options.path.split('.') : [];
        const fieldNode = addArgumentToFieldNode(info.fieldNodes[0], path, name, variable_name);
        return {
            ...info,
            fieldNodes: [fieldNode],
            operation: {
                ...info.operation,
                selectionSet: {
                    kind: Kind.SELECTION_SET,
                    selections: [fieldNode],
                },
                variableDefinitions,
            },
            variableValues: addVariableValue(info, variable_name, value, type),
        };
    }
}
