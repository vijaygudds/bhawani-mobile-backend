import { ActionListDTO } from 'src/qnatk/src';

export const ContainerTypeAction: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add ContainerType, ',
        ui: {
            mode: 'form',
            title: 'Add New ContainerType',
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
        description: 'Edit ContainerType',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit ContainerType',
            message: 'Edit ContainerType ?',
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
        description: 'Delete ContainerType',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Delete ContainerType',
            message: 'Delete ContainerType ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {
            is_active: false,
        },
        returnModel: false,
    },
};
