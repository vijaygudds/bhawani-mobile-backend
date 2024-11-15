import { ActionListDTO } from 'src/qnatk/src';

export const ItemActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add Item, ',
        ui: {
            mode: 'form',
            title: 'Add New Item',
            message: 'Please fill the details',
            okLabel: 'Add',
            cancelLabel: 'Cancel',
        },
        abstract: true,
        returnModel: false,
    },
    edit: {
        name: 'edit',
        label: 'Edit',
        icon: 'edit',
        description: 'Edit Item',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Item',
            message: 'Edit Item ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        // condition: {
        //     is_active: false,
        // },
        returnModel: false,
    },
    deactivate: {
        name: 'deactivate',
        label: 'Deactivate',
        icon: 'unpublished',
        description: 'Deactivate a Item',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Item?',
            message: 'Are you sure you want to deactivate this Item?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            is_active: true,
        },
        returnModel: false,
    },
    activate: {
        name: 'activate',
        label: 'Activate',
        icon: 'unpublished',
        description: 'Activate a Item',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Item?',
            message: 'Are you sure you want to deactivate this Item?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            is_active: false,
        },
        returnModel: false,
    },
};
