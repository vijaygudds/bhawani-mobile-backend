import { ActionListDTO } from '../qnatk/src';

export const LegalAccountInfoActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add LegalCase Info on, related accounts',
        ui: {
            mode: 'form',
            title: 'Add New Legal Info ',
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
        description: 'Edit Legal Account Info on, related accounts',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit LegalInfo on, related accounts',
            message: 'Edit Legal Info ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {},
        returnModel: false,
    },
};
