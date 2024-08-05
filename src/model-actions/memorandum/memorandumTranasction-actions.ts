import { ActionListDTO } from 'src/qnatk/src';

export const memorandumTranasctionActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add New Memorandum Transaction, ',
        ui: {
            mode: 'form',
            title: 'Add New Memorandum Transaction',
            message: 'Please fill the details',
            okLabel: 'Add',
            cancelLabel: 'Cancel',
        },

        returnModel: false,
    },
    edit: {
        name: 'edit',
        label: 'Edit',
        icon: 'edit',
        description: 'Edit Transaction',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Transaction',
            message:
                'Edit Transaction ?. are you sure you want to edit this transaction',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {},
        returnModel: false,
    },
    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'delete',
        description: 'Delete Transaction, related to transaction and rows',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Delete Transaction',
            message: 'Delete Transaction with related rows and transaction ?',
            cancelLabel: 'Cancel',
            okLabel: 'Delete',
        },

        condition: {},
        returnModel: false,
    },
    generate: {
        name: 'generate',
        label: 'Generate',
        icon: 'edit',
        description: 'Generate Memorandum Transactions',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Generate Memorandum Transactions',
            message: 'Generate Memorandum Transactions ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {},
        returnModel: false,
    },
    details: {
        name: 'details',
        label: 'Details',
        icon: 'add',
        description: 'Memorandum Transaction Details',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Memorandum Transaction Details',
            message: 'Memorandum Transaction Details',
            cancelLabel: 'Cancel',
            okLabel: 'Details',
        },
        returnModel: false,
        condition: {},
    },
};
