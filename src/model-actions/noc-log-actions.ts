import { ActionListDTO } from '../qnatk/src';

export const NocLogActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add Noc Log',
        ui: {
            mode: 'form',
            title: 'Add New Noc Log',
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
        description: 'Edit Noc Log',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Noc Log',
            message: 'Edit Noc Log ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {},
        returnModel: false,
    },

    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'unpublished',
        description: 'Delete a Noc Log',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Delete NOC Log?',
            message: 'Are you sure you want to Delete this Noc Log?',
            okLabel: 'Delete',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
    receive: {
        name: 'receive',
        label: 'Receive',
        icon: 'unpublished',
        description: 'Receive NOC',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Received New Noc',
            message: 'Please fill the details',
            okLabel: 'Received',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
    send: {
        name: 'send',
        label: 'Send',
        icon: 'arrow_forward',
        description: 'Send NOC',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Send New Noc',
            message: 'Please fill the details',
            okLabel: 'Send',
            cancelLabel: 'Cancel',
        },

        condition: {
            // send_at: null,
        },
        returnModel: false,
    },
    hold: {
        name: 'hold',
        label: 'Hold',
        icon: 'front_hand',
        description: 'Hold NOC',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'HOld Noc',
            message: 'Please fill the details',
            okLabel: 'Hold',
            cancelLabel: 'Cancel',
        },

        condition: {
            // is_noc_hold: false,
        },
        returnModel: false,
    },
    dispatch: {
        name: 'dispatch',
        label: 'Dispatch',
        icon: 'unpublished',
        description: 'Dispatch NOC',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Dispatch this Noc',
            message: 'Please fill the details',
            okLabel: 'Dispatch',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
    return: {
        name: 'return',
        label: 'Return',
        icon: 'unpublished',
        description: 'Return NOC',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Return this Noc',
            message: 'Please fill the details',
            okLabel: 'Return',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
    return_receive: {
        name: 'return_receive',
        label: 'Return Receive',
        icon: 'unpublished',
        description: 'Return Received NOC',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Return Received this Noc',
            message: 'Please fill the details',
            okLabel: 'Return Received',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
};
