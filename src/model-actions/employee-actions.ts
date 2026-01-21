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
    activate: {
        name: 'activate',
        label: 'Activate',
        icon: 'published',
        description: 'Activate a Employee',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Activate Employee?',
            message: 'Are you sure you want to Activate this Employee?',
            okLabel: 'Activate',
            cancelLabel: 'Cancel',
        },

        condition: {
            is_active: false,
        },
        returnModel: false,
    },
    deactivate: {
        name: 'deactivate',
        label: 'Deactivate',
        icon: 'unpublished',
        description: 'Deactivate a Employee',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Employee?',
            message: 'Are you sure you want to deactivate this Employee?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            is_active: true,
        },
        returnModel: false,
    },
    // blacklist: {
    //     name: 'blacklist',
    //     label: 'Blacklist',
    //     icon: 'block',
    //     iconColor: 'red',
    //     description:
    //         'Deactivate a Employee, and stop his all current accounts in freeze to be operated.',
    //     mode: 'SingleRecord',
    //     ui: {
    //         mode: 'confirmation',
    //         title: 'Blacklist Employee?',
    //         message: 'Are you sure you want to blacklist this Employee?',
    //         okLabel: 'Blacklist',
    //         cancelLabel: 'Cancel',
    //     },
    //     loadBy: 'id',

    //     condition: {},
    //     returnModel: false,
    // },
    blacklist: {
        name: 'blacklist',
        label: {
            BlackList: {
                employee_status: 'REGULAR',
            },
            REGULAR: {
                employee_status: 'BlackList',
            },
        },
        icon: {
            block: {
                employee_status: 'REGULAR',
            },
            check_circle: {
                employee_status: 'BlackList',
            },
        },
        iconColor: {
            red: {
                employee_status: 'REGULAR',
            },
            green: {
                employee_status: 'BlackList',
            },
        },
        description: 'Activate & Deactivate Action Perform on Employee',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Blacklist Employee??',
            message: 'Are you sure you want to Perform this Action Employee?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            // is_active: true,
        },
        abstract: true,
        returnModel: false,
    },
    leaveDetails: {
        name: 'leaveDetails',
        label: 'Leave Details',
        icon: 'details',
        description: 'Leave Details',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Leave Details',
            message: 'Leave Details ?',
            cancelLabel: 'Cancel',
            okLabel: 'Details',
        },

        condition: {},
        returnModel: false,
    },

    details: {
        name: 'details',
        loadBy: 'id',
    } as ActionDTO,
};
