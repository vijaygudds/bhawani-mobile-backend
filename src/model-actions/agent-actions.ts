import { ActionListDTO } from '../qnatk/src';

export const AgentActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add Agent',
        ui: {
            mode: 'form',
            title: 'Add New Agent',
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
        description: 'Edit Agent',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Agent',
            message: 'Edit Agent ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {
            ActiveStatus: true,
        },
        returnModel: false,
    },

    deactivate: {
        name: 'deactivate',
        label: 'Deactivate',
        icon: 'unpublished',
        description:
            'Deactivate a staff, so he cannot open any new account, old accounts will keep working',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Member?',
            message: 'Are you sure you want to deactivate this member?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            ActiveStatus: true,
        },
        returnModel: false,
    },
    activate: {
        name: 'activate',
        label: 'Activate',
        icon: 'unpublished',
        description:
            'Activate a staff, so he cannot open any new account, old accounts will keep working',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Staff?',
            message: 'Are you sure you want to deactivate this member?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            ActiveStatus: false,
        },
        returnModel: false,
    },
    documents: {
        name: 'documents',
        label: 'Documents',
        icon: 'add',
        description: 'Manage Documents',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Add Documents',
            message: 'Add Documents ?',
            cancelLabel: 'Cancel',
            okLabel: 'Add Documents',
        },
        abstract: true,
        returnModel: false,
        condition: {},
    },
    guarantor: {
        name: 'guarantor',
        label: 'Guarantor',
        icon: 'add',
        description: 'Manage Guarantor',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Add Guarantor',
            message: 'Add Guarantor ?',
            cancelLabel: 'Cancel',
            okLabel: 'Add Guarantor',
        },
        abstract: true,
        returnModel: false,
        condition: {},
    },
    details: {
        name: 'details',
        label: 'Details',
        icon: 'add',
        description: 'Agent Details',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Agent Details',
            message: 'Agent Details',
            cancelLabel: 'Cancel',
            okLabel: 'Statement',
        },
        returnModel: false,
        condition: {
            id: 0, // not visible in any row
        },
    },
    team: {
        name: 'team',
        mode: 'SingleRecord',
        label: 'Team',
        icon: 'add',
        iconColor: 'red',
        description: ' Team Details',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Team Details',
            message: '...',
            okLabel: '',
            cancelLabel: 'Cancel',
        },
        condition: {},

        returnModel: false,
    },
    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'delete',
        description: 'Delete Agent',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Delete Agent',
            message: 'Delete Agent ?',
            cancelLabel: 'Cancel',
            okLabel: 'Delete',
        },

        condition: {},
        returnModel: false,
    },
    cadreHistory: {
        name: 'cadreHistory',
        mode: 'SingleRecord',
        label: 'Cadre History',
        icon: 'info',
        iconColor: 'primary',
        description: 'View details',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'View Details for Cadre  log',
            message: '...',
            okLabel: '',
            cancelLabel: 'Cancel',
        },
        condition: {},

        returnModel: false,
    },
};
