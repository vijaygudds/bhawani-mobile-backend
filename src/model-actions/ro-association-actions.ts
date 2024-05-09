import { ActionListDTO } from '../qnatk/src';

export const RoAssociationActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add New MoAndRo',
        ui: {
            mode: 'form',
            title: 'Add New MoAndRo',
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
        description: 'Edit MoAndRo',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit MoAndRo',
            message: 'Edit MoAndRo ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {},
        returnModel: false,
    },
    // delete: {
    //     name: 'delete',
    //     label: 'Delete',
    //     icon: 'delete',
    //     description: 'Delete Transaction, related to transaction and rows',
    //     mode: 'MultiRecord',
    //     loadBy: 'id',
    //     ui: {
    //         mode: 'form',
    //         title: 'Delete Transaction',
    //         message: 'Delete Transaction with related rows and transaction ?',
    //         cancelLabel: 'Cancel',
    //         okLabel: 'Delete',
    //     },

    //     condition: {},
    //     returnModel: false,
    // },
};
