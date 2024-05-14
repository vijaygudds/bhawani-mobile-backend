import { ActionDTO, ActionListDTO } from '../qnatk/src';

export const AccountTransactionActions: ActionListDTO = {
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
    requestEdit: {
        name: 'requestEdit',
        mode: 'SingleRecord',
        label: 'Request Edit',
        icon: 'add',
        iconColor: 'red',
        description: 'Request Edit',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Request Edit',
            message: 'Please fill the details',
            okLabel: 'Add',
            cancelLabel: 'Cancel',
        },

        returnModel: false,
    },
    requestDelete: {
        name: 'requestDelete',
        label: 'Request Delete',
        icon: 'delete',
        description: 'Request For Delete Transaction',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Request For Delete this Transaction',
            message:
                'Request For Delete Transaction, with related Rows and Transactions  ?',
            cancelLabel: 'Cancel',
            okLabel: 'Delete',
        },

        condition: {},
        returnModel: false,
    },
    // details: {
    //     name: 'details',
    //     label: 'Details',
    //     loadBy: 'id',
    // } as ActionDTO,
    details: {
        name: 'details',
        label: 'Details',
        icon: 'add',
        description: 'Transaction Details',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Transaction Details',
            message: 'Transaction Details',
            cancelLabel: 'Cancel',
            okLabel: 'Details',
        },
        returnModel: false,
        condition: {},
    },
    invoiceCancel: {
        name: 'invoiceCancel',
        label: 'Cancel Invoice',
        icon: 'unpublished',
        description: 'Cancel this Invoice  for related Rows and Transactions ?',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Cancel Invoice?',
            message: 'Are you sure you want to Cancel this Invoice?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            is_sale_invoice: true,
        },
        returnModel: false,
    },
};
