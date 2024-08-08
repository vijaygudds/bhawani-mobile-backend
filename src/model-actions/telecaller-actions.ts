import { ActionListDTO } from '../qnatk/src';

export const TeleCallerActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New TeleCaller',
        icon: 'add',
        iconColor: 'red',
        description: 'add New TeleCaller',
        ui: {
            mode: 'form',
            title: 'Add New TeleCaller',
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
        description: 'Edit TeleCaller',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit TeleCaller',
            message: 'Edit TeleCaller ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {},
        returnModel: false,
    },
    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'delete',
        description:
            'Delete TeleCaller before check associated account in association',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Delete TeleCaller',
            message: 'Delete TeleCaller ?',
            cancelLabel: 'Cancel',
            okLabel: 'Delete',
        },

        condition: {},
        returnModel: false,
    },
    csvImport: {
        name: 'csvImport',
        label: 'Associate Account',
        icon: 'import_export',
        description: 'CSV Importer',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'CSV Importer',
            message: 'CSV Importer ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },
        condition: {},
        returnModel: false,
    },
    removeAssociation: {
        name: 'removeAssociation',
        label: 'Remove Association',
        icon: 'delete',
        description: 'Remove Associate Account this TeleCaller ?',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Remove Association',
            message:
                'Are you sure you want to Remove this TeleCaller from account? ?',
            okLabel: 'Remove',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
};
