import { ActionListDTO } from '../qnatk/src';

export const ShareActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add Agent',
        ui: {
            mode: 'form',
            title: 'Add New Agent',
            message: 'Please fill the details',
            okLabel: 'Add',
            cancelLabel: 'Cancel',
        },

        returnModel: false,
    },
    purchase: {
        name: 'purchase',
        label: 'Purchase',
        icon: 'purchase',
        description: 'Purchase Share',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Purchase Share',
            message: 'Purchase Share ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {},
        returnModel: false,
    },
    transfer: {
        name: 'transfer',
        label: 'Transfer',
        icon: 'transfer',
        description: 'Transfer Share',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Transfer Share',
            message: 'Transfer Share ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {},
        returnModel: false,
    },
    buyback: {
        name: 'buyback',
        label: 'Buy Back',
        icon: 'buy',
        description: 'Buy Back Share',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Buy Back Share',
            message: 'Buy Back Share ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {},
        returnModel: false,
    },

    deactivate: {
        name: 'deactivate',
        label: 'Deactivate',
        icon: 'unpublished',
        description:
            'Deactivate a staff, so he cannot open any new account, old accounts will keep working',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Member?',
            message: 'Are you sure you want to deactivate this member?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            ActiveStatus: true,
        },
        returnModel: false,
    },
    activate: {
        name: 'activate',
        label: 'Activate',
        icon: 'unpublished',
        description:
            'Activate a staff, so he cannot open any new account, old accounts will keep working',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Staff?',
            message: 'Are you sure you want to deactivate this member?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            ActiveStatus: false,
        },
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
    guarantor: {
        name: 'guarantor',
        label: 'Guarantor',
        icon: 'add',
        description: 'Manage Guarantor',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Add Guarantor',
            message: 'Add Guarantor ?',
            cancelLabel: 'Cancel',
            okLabel: 'Add Guarantor',
        },
        abstract: true,
        returnModel: false,
        condition: {},
    },
    details: {
        name: 'details',
        label: 'Details',
        icon: 'add',
        description: 'Agent Details',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Agent Details',
            message: 'Agent Details',
            cancelLabel: 'Cancel',
            okLabel: 'Statement',
        },
        returnModel: false,
        condition: {
            id: 0, // not visible in any row
        },
    },
};
