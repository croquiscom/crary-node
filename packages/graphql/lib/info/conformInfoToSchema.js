import { Transformer as DelegateTransformer } from '@graphql-tools/delegate';
import { Kind, OperationTypeNode } from 'graphql';
export function conformInfoToSchema(info, schema, field_name) {
    let rootSelectionSet;
    if (field_name) {
        let selections = [];
        let args = [];
        info.fieldNodes.forEach((field) => {
            const fieldSelections = field.selectionSet ? field.selectionSet.selections : [];
            selections = selections.concat(fieldSelections);
            args = args.concat(field.arguments || []);
        });
        let selectionSet;
        if (selections.length > 0) {
            selectionSet = {
                kind: Kind.SELECTION_SET,
                selections,
            };
        }
        const rootField = {
            kind: Kind.FIELD,
            arguments: args,
            selectionSet,
            name: {
                kind: Kind.NAME,
                value: field_name,
            },
        };
        rootSelectionSet = {
            kind: Kind.SELECTION_SET,
            selections: [rootField],
        };
    }
    else {
        rootSelectionSet = {
            kind: Kind.SELECTION_SET,
            selections: info.fieldNodes,
        };
    }
    const document = {
        kind: Kind.DOCUMENT,
        definitions: [
            {
                kind: Kind.OPERATION_DEFINITION,
                operation: OperationTypeNode.QUERY,
                selectionSet: rootSelectionSet,
                variableDefinitions: [],
            },
            ...Object.keys(info.fragments).map((fragmentName) => info.fragments[fragmentName]),
        ],
    };
    const original_request = { document, operationType: OperationTypeNode.QUERY, variables: {} };
    const delegation_context = {
        subschema: schema,
        targetSchema: schema,
        info: info,
        returnType: info.returnType,
        transforms: [],
        transformedSchema: schema,
    };
    const transformer = new DelegateTransformer(delegation_context);
    const transformed = transformer.transformRequest(original_request);
    const definition = transformed.document.definitions[0];
    return {
        ...info,
        fieldNodes: definition.selectionSet.selections,
    };
}
