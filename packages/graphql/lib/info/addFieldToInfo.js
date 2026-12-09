import { Kind } from 'graphql';
function addFieldToFieldNode(fieldNode, path, name) {
    if (!fieldNode.selectionSet) {
        return fieldNode;
    }
    if (path.length === 0) {
        const exist = fieldNode.selectionSet.selections.some((selection) => {
            return selection.kind === 'Field' && selection.name.value === name;
        });
        if (exist) {
            return fieldNode;
        }
        const new_selection = {
            kind: Kind.FIELD,
            name: {
                kind: Kind.NAME,
                value: name,
            },
        };
        const selections = [...fieldNode.selectionSet.selections, new_selection];
        return {
            ...fieldNode,
            selectionSet: {
                ...fieldNode.selectionSet,
                selections,
            },
        };
    }
    else {
        const selections = fieldNode.selectionSet.selections.map((selection) => {
            if (selection.kind === 'Field' && selection.name.value === path[0]) {
                const target = selection.selectionSet
                    ? selection
                    : { ...selection, selectionSet: { kind: Kind.SELECTION_SET, selections: [] } };
                return addFieldToFieldNode(target, path.slice(1), name);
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
}
export function addFieldToInfo(info, name, options = {}) {
    const path = options.path ? options.path.split('.') : [];
    const fieldNode = addFieldToFieldNode(info.fieldNodes[0], path, name);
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
