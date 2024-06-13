import { ActionListDTO } from '../qnatk/src';

export const AccountDocumentsActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add Document',
        ui: {
            mode: 'form',
            title: 'Add New Document',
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
        description: 'Edit Document',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Document',
            message: 'Edit Document ?',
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
            'Deactivate a Document, so he cannot open any new account, old accounts will keep working',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Document?',
            message: 'Are you sure you want to deactivate this Document?',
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
        description:
            'Activate a Document, so he cannot open any new account, old accounts will keep working',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Document?',
            message: 'Are you sure you want to deactivate this Document?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            is_active: true,
        },
        returnModel: false,
    },
    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'delete',
        description: 'Remove Document for related Entity?',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Delete Entity Documents?',
            message: 'Are You sure do you want to remove  this document ?',
            cancelLabel: 'Cancel',
            okLabel: 'Delete',
        },

        condition: {},
        returnModel: false,
    },
};
