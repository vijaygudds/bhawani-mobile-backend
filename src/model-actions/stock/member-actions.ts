import { ActionListDTO } from 'src/qnatk/src';

export const StockMemberActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add Stock Member, ',
        ui: {
            mode: 'form',
            title: 'Add New Member',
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
        description: 'Edit Member',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Member',
            message: 'Edit Member ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {
            is_active: false,
        },
        returnModel: false,
    },
};
