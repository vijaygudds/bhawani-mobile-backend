import { ActionListDTO } from '../qnatk/src';

export const AccountJointMemberActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add Joint Member',
        ui: {
            mode: 'form',
            title: 'Add New Joint Member',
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
        description: 'Edit Joint Member',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Joint Member',
            message: 'Edit Joint Member ?',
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
        description: 'Remove Joint Member for related Entity?',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Delete Entity Joint Member?',
            message: 'Are You sure do you want to remove  this Joint Member ?',
            cancelLabel: 'Cancel',
            okLabel: 'Delete',
        },

        condition: {},
        returnModel: false,
    },
};
