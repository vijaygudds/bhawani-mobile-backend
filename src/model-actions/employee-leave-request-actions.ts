import { ActionDTO, ActionListDTO } from '../qnatk/src';

export const EmployeeLeaveRequestActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add Employee Leave Request,',
        ui: {
            mode: 'form',
            title: 'Add New Employee Leave Request',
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
        description: 'Edit Employee Leave Request',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Employee Leave Request',
            message: 'Edit Employee Leave Request ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {
            status: 'Pending',
        },
        returnModel: false,
    },
    approve: {
        name: 'approve',
        label: 'Approved',
        icon: 'check_circle',
        iconColor: 'green',
        description: 'Approved Employee Leave Request',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Approved Employee Leave Request?',
            message:
                'Are you sure you want to Approved this Employee Leave Request?',
            okLabel: 'Approved',
            cancelLabel: 'Cancel',
        },

        condition: {
            status: 'Pending',
        },
        returnModel: false,
    },
    reject: {
        name: 'reject',
        iconColor: 'red',
        label: 'Reject',
        icon: 'cancel',
        description: 'Reject a Employee Leave Request',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Activate Employee Leave Request?',
            message:
                'Are you sure you want to Reject this Employee Leave Request?',
            okLabel: 'Activate',
            cancelLabel: 'Cancel',
        },

        condition: {
            status: 'Pending',
        },
        returnModel: false,
    },
    delete: {
        name: 'delete',
        label: 'Delete  ',
        icon: 'delete',
        description: 'Delete Employee Leave Request',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Delete Employee Leave Request',
            message: 'Delete Employee Leave Request ?',
            cancelLabel: 'Cancel',
            okLabel: 'Delete',
        },

        // condition: {
        //     status: 'Pending',
        // },
        returnModel: false,
    },
    details: {
        name: 'details',
        loadBy: 'id',
    } as ActionDTO,
};
