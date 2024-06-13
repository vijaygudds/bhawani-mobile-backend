import { ActionListDTO } from '../qnatk/src';

export const AgentGuarantorActions: ActionListDTO = {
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
    // edit: {
    //     name: 'edit',
    //     label: 'Edit',
    //     icon: 'edit',
    //     description: 'Edit Agent',
    //     mode: 'SingleRecord',
    //     loadBy: 'id',
    //     ui: {
    //         mode: 'form',
    //         title: 'Edit Agent',
    //         message: 'Edit Agent ?',
    //         cancelLabel: 'Cancel',
    //         okLabel: 'Save',
    //     },

    //     condition: {
    //         is_active: false,
    //     },
    //     returnModel: false,
    // },

    // deactivate: {
    //     name: 'deactivate',
    //     label: 'Deactivate',
    //     icon: 'unpublished',
    //     description:
    //         'Deactivate a staff, so he cannot open any new account, old accounts will keep working',
    //     mode: 'SingleRecord',
    //     loadBy: 'id',
    //     ui: {
    //         mode: 'confirmation',
    //         title: 'Deactivate Member?',
    //         message: 'Are you sure you want to deactivate this member?',
    //         okLabel: 'Deactivate',
    //         cancelLabel: 'Cancel',
    //     },

    //     condition: {
    //         is_active: true,
    //     },
    //     returnModel: false,
    // },
    // activate: {
    //     name: 'activate',
    //     label: 'Activate',
    //     icon: 'unpublished',
    //     description:
    //         'Activate a staff, so he cannot open any new account, old accounts will keep working',
    //     mode: 'SingleRecord',
    //     loadBy: 'id',
    //     ui: {
    //         mode: 'confirmation',
    //         title: 'Deactivate Staff?',
    //         message: 'Are you sure you want to deactivate this member?',
    //         okLabel: 'Deactivate',
    //         cancelLabel: 'Cancel',
    //     },

    //     condition: {
    //         is_active: true,
    //     },
    //     returnModel: false,
    // },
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
    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'delete',
        description: 'Remove Guarantor for related Agent?',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Delete Agent Guarantor?',
            message: 'Are You sure do you want to remove  Guarantor ?',
            cancelLabel: 'Cancel',
            okLabel: 'Delete',
        },

        condition: {},
        returnModel: false,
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
};
