import { ActionListDTO } from '../qnatk/src';

export const BankActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add staff, and create related accounts',
        ui: {
            mode: 'form',
            title: 'Add New Staff',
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
        description: 'Edit Staff',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Member',
            message: 'Edit Member ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {},
        returnModel: false,
    },

    bankBranch: {
        name: 'bankBranch',
        label: 'bankBranch',
        icon: 'unpublished',
        description: 'Crete bank Branch',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Add Bank Branch?',
            message: 'Are you sure you want to Create?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {},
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
            is_active: false,
        },
        returnModel: false,
    },
};
