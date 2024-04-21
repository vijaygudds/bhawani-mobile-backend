import { ActionListDTO } from '../qnatk/src';

export const BhawaniConfigActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add New Configuration',
        ui: {
            mode: 'form',
            title: 'Add New Configuration',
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
        description: 'Edit Configuration',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Configuration',
            message: 'Edit Configuration ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {},
        returnModel: false,
    },
    value: {
        name: 'value',
        label: 'Value',
        icon: 'edit',
        description: 'Update Value',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Update Value',
            message: 'Update Value?',
            cancelLabel: 'Cancel',
            okLabel: 'Update',
        },

        condition: {},
        returnModel: false,
    },
};
