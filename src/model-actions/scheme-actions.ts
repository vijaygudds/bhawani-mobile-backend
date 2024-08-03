import { ActionListDTO } from '../qnatk/src';

export const SchemeActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add scheme, and create related accounts',
        ui: {
            mode: 'form',
            title: 'Add New Scheme',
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
        description: 'Edit Scheme',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Scheme',
            message: 'Edit Scheme ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {
            ActiveStatus: true,
        },
        returnModel: false,
    },

    deactivate: {
        name: 'deactivate',
        label: 'Deactivate',
        icon: 'unpublished',
        description:
            'Deactivate a Scheme, so he cannot open any new account, old accounts will keep working',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Scheme?',
            message: 'Are you sure you want to deactivate this Scheme?',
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
            'Activate a Scheme, so he cannot open any new account, old accounts will keep working',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Scheme?',
            message: 'Are you sure you want to deactivate this Scheme?',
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
        baseModel: 'Scheme',
        description:
            ' Delete this Scheme, before deleting auto created Account on this Scheme and no other account in this Scheme',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Delete Scheme?',
            message:
                'Are you sure you want to delete this Scheme with delete related all default account?',
            okLabel: 'Delete',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
};
