import { ActionListDTO } from '../qnatk/src';

export const BranchActions: ActionListDTO = {
    SwapAllowLogin: {
        name: 'SwapAllowLogin',

        label: 'Swap Allow Login',
        icon: 'done',
        iconColor: 'red',
        description: '',
        mode: 'NoRecord',
        ui: {
            mode: 'form',
            title: 'Mark Allowed Login ?',
            message: ' Are you sure you want to Allow Login Enalbed or Disable',
            okLabel: 'Add',
            cancelLabel: 'Cancel',
        },

        returnModel: false,
    },
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add branch, and create related accounts',
        ui: {
            mode: 'form',
            title: 'Add New Branch',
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
        description: 'Edit Branch',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Branch',
            message: 'Edit Branch ?',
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
            'Deactivate a Branch, so he cannot open any new account, old accounts will keep working',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Branch?',
            message: 'Are you sure you want to deactivate this Branch?',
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
            'Activate a Branch, so he cannot open any new account, old accounts will keep working',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Branch?',
            message: 'Are you sure you want to deactivate this Branch?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            is_active: false,
        },
        returnModel: false,
    },
    performClosing: {
        name: 'performClosing',
        label: 'Perform Closing',
        icon: 'psychology',
        description:
            'Do perform Closing OFF a Branch, so he can`t Performing In Closing',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'perform Closing Branch?',
            message:
                'Are you sure you want to Swap perform Closing this Branch?',
            okLabel: 'Submit',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
    allowLogin: {
        name: 'allowLogin',
        label: 'Allow Login',
        icon: 'swap_horiz',
        description: 'Do Allow Login OFF a Branch, so his staff can`t Login ',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Allow Login Branch?',
            message: 'Are you sure you want to Swap Allow Login this Branch?',
            okLabel: 'Submit',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
    closing: {
        name: 'closing',
        mode: 'SingleRecord',
        label: 'Close',
        icon: 'add',
        iconColor: 'red',
        description: 'Perform Closing',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Perform closing for this branch',
            message: '...',
            okLabel: 'Do Closing',
            cancelLabel: 'Cancel',
        },
        condition: {
            closing: 'MANUAL',
        },

        returnModel: false,
    },
    details: {
        name: 'details',
        mode: 'SingleRecord',
        label: 'Details',
        icon: 'info',
        iconColor: 'primary',
        description: 'View details',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'View Details for this branch',
            message: '...',
            okLabel: '',
            cancelLabel: 'Cancel',
        },
        condition: {},

        returnModel: false,
    },
    godown: {
        name: 'godown',
        mode: 'SingleRecord',
        label: 'Godown',
        icon: 'add',
        iconColor: 'red',
        description: 'add branch godown',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Add Godown for this branch',
            message: '...',
            okLabel: '',
            cancelLabel: 'Cancel',
        },
        condition: {},

        returnModel: false,
    },
};
