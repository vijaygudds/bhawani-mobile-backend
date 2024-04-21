import { ActionListDTO } from 'src/qnatk/src';

export const ContainerRowAction: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add Container Row, ',
        ui: {
            mode: 'form',
            title: 'Add New Container Row',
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
        description: 'Edit Container Row',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Container Row',
            message: 'Edit Container Row ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {
            is_active: false,
        },
        returnModel: false,
    },
    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'delete',
        description: 'Delete Container Row',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Delete Container Row',
            message: 'Delete Container Row ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {
            is_active: false,
        },
        returnModel: false,
    },
};
