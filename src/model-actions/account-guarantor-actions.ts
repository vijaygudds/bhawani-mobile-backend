import { ActionListDTO } from '../qnatk/src';

export const AccountGuarantorActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add Account Guarantors',
        ui: {
            mode: 'form',
            title: 'Add New Account Guarantors',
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
        description: 'Edit Account Guarantors',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Account Guarantors',
            message: 'Edit Account Guarantors ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        // condition: {
        //     is_active: false,
        // },
        returnModel: false,
    },
    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'delete',
        description: 'Delete Account Guarantors',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Delete Account Guarantors',
            message: 'Delete Account Guarantors ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        // condition: {
        //     is_active: false,
        // },
        returnModel: false,
    },

    documents: {
        name: 'documents',
        label: 'Documents',
        icon: 'add',
        description: 'Manage Documents',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Add Documents',
            message: 'Add Documents ?',
            cancelLabel: 'Cancel',
            okLabel: 'Add Documents',
        },
        abstract: true,
        returnModel: false,
        condition: {},
    },
};
