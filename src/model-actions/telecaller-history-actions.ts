import { ActionListDTO } from '../qnatk/src';

export const TeleCallerHistoryActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New History',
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
        description: 'Delete Account Association',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Delete Account Association',
            message: 'Delete Account Association ?',
            cancelLabel: 'Cancel',
            okLabel: 'Delete',
        },

        condition: { final_to_date: null },
        returnModel: false,
    },
};
