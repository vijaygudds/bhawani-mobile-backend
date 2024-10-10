import { ActionDTO, ActionListDTO } from '../qnatk/src';

export const TransactionRequestActions: ActionListDTO = {
    reject: {
        name: 'reject',
        label: 'Reject',
        icon: 'swipe_left_alt',
        description: 'Reject Transaction Request ',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Reject Transaction',
            message:
                'Are you sure do i want to Reject this  transaction Request ?',
            cancelLabel: 'Cancel',
            okLabel: 'Reject',
        },

        condition: {},
        returnModel: false,
    },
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
    details: {
        name: 'details',
        mode: 'SingleRecord',
        label: 'Details',
        icon: 'info',
        iconColor: 'primary',
        description: 'View details',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'View Details for this Request',
            message: '...',
            okLabel: '',
            cancelLabel: 'Cancel',
        },
        condition: {},

        returnModel: false,
    },
};
