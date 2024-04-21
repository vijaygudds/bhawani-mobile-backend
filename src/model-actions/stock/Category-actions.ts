import { ActionListDTO } from 'src/qnatk/src';

export const CategoryActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add Stock Category, ',
        ui: {
            mode: 'form',
            title: 'Add New Category',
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
        description: 'Edit Category',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Category',
            message: 'Edit Category ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {
            is_active: false,
        },
        returnModel: false,
    },
    deactivate: {
        name: 'deactivate',
        label: 'Deactivate',
        icon: 'unpublished',
        description: 'Deactivate a Category',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Item?',
            message: 'Are you sure you want to deactivate this Category?',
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
        description: 'Activate a Category',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Category?',
            message: 'Are you sure you want to deactivate this Category?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            is_active: true,
        },
        returnModel: false,
    },
};
