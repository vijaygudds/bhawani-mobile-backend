import { ActionDTO, ActionListDTO } from '../qnatk/src';

export const AccountTransactionActions: ActionListDTO = {
    // create: {
    //     name: 'create',
    //     mode: 'NoRecord',
    //     label: 'Add New',
    //     icon: 'add',
    //     iconColor: 'red',
    //     description: 'add Agent',
    //     ui: {
    //         mode: 'form',
    //         title: 'Add New Agent',
    //         message: 'Please fill the details',
    //         okLabel: 'Add',
    //         cancelLabel: 'Cancel',
    //     },

    //     returnModel: false,
    // },
    requestEdit: {
        name: 'requestEdit',
        mode: 'SingleRecord',
        label: 'Request Edit',
        icon: 'add',
        iconColor: 'red',
        description: 'Request Edit',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Request Edit',
            message: 'Please fill the details',
            okLabel: 'Add',
            cancelLabel: 'Cancel',
        },

        returnModel: false,
    },
    requestDelete: {
        name: 'requestDelete',
        label: 'Request Delete',
        icon: 'delete',
        description: 'Request For Delete Transaction',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Request For Delete this Transaction',
            message:
                'Request For Delete Transaction, with related Rows and Transactions  ?',
            cancelLabel: 'Cancel',
            okLabel: 'Delete',
        },

        condition: {},
        returnModel: false,
    },
    details: {
        name: 'details',
        label: 'Details',
        loadBy: 'id',
    } as ActionDTO,
};
