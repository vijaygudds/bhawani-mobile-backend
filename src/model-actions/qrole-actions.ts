import { ActionListDTO } from '../qnatk/src';

export const QRoleActions: ActionListDTO = {
    updatePermissions: {
        name: 'updatePermissions',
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
};
