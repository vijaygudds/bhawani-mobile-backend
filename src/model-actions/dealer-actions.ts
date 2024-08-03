import { ActionListDTO } from '../qnatk/src';

export const DealerActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add Dealer',
        ui: {
            mode: 'form',
            title: 'Add New Dealer',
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
        description: 'Edit Dealer',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Dealer',
            message: 'Edit Dealer ?',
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
    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'delete',
        description: 'Dealer Delete, first check all accounts ',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Dealer Staff?',
            message: 'Are you sure you want to delete this Dealer?',
            okLabel: 'Delete',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
    details: {
        name: 'details',
        label: 'Details',
        icon: 'add',
        description: 'Dealer Details',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Dealer Details',
            message: 'Dealer Details',
            cancelLabel: 'Cancel',
            okLabel: 'Details',
        },
        returnModel: false,
        condition: {},
    },
};
