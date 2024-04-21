import { ActionDTO, ActionListDTO } from '../qnatk/src';

export const EmployeeActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add Employee,',
        ui: {
            mode: 'form',
            title: 'Add New Employee',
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
        description: 'Edit Employee',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Employee',
            message: 'Edit Employee ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {
            is_active: true,
        },
        returnModel: false,
    },
    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'delete',
        description: 'Delete Employee',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Delete Employee',
            message: 'Delete Employee ?',
            cancelLabel: 'Cancel',
            okLabel: 'Delete',
        },

        condition: {},
        returnModel: false,
    },
    deactivate: {
        name: 'deactivate',
        label: 'Deactivate',
        icon: 'unpublished',
        description:
            'Deactivate a Employee, so he cannot open any new account, old accounts will keep working',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Member?',
            message: 'Are you sure you want to deactivate this Employee?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            is_active: false,
        },
        returnModel: false,
    },
    blacklist: {
        name: 'blacklist',
        label: 'Blacklist',
        icon: 'block',
        iconColor: 'red',
        description:
            'Deactivate a Employee, and stop his all current accounts in freeze to be operated.',
        mode: 'SingleRecord',
        ui: {
            mode: 'confirmation',
            title: 'Blacklist Employee?',
            message: 'Are you sure you want to blacklist this Employee?',
            okLabel: 'Blacklist',
            cancelLabel: 'Cancel',
        },
        loadBy: 'id',

        condition: {
            is_active: false,
        },
        returnModel: false,
    },

    // details: {
    //     name: 'details',
    //     loadBy: 'id',
    // } as ActionDTO,
};
