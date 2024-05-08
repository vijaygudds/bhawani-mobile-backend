import { ActionDTO, ActionListDTO } from '../qnatk/src';

export const TransactionRequestActions: ActionListDTO = {
    edit: {
        name: 'edit',
        label: 'Edit',
        icon: 'edit',
        description: 'Edit Transaction Narration',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Transaction Narration',
            message: 'Edit Transaction Narration ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },
        abstract: true,
        returnModel: false,
        condition: {},
    },
    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'delete',
        description: 'Delete Transaction, related to transaction and rows',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Delete Transaction',
            message: 'Delete Transaction with related rows and transaction ?',
            cancelLabel: 'Cancel',
            okLabel: 'Delete',
        },

        condition: {},
        returnModel: false,
    },
};
