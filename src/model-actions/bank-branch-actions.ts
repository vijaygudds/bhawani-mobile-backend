import { ActionListDTO } from '../qnatk/src';

export const BankBranchActions: ActionListDTO = {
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

    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'unpublished',
        description: 'Delete Bank Branch',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Delete Bank Branch?',
            message: 'Are you sure you want to Delete Bank Branch?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
};
