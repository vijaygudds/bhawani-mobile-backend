import { ActionListDTO } from '../qnatk/src';

export const ContentFileActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add Content',
        ui: {
            mode: 'form',
            title: 'Add New Content',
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
        description: 'Edit Record',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Record',
            message: 'Edit Record ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {
            // is_active: false,
        },
        returnModel: false,
    },
    content: {
        name: 'content',
        label: 'Edit Content',
        icon: 'edit',
        description: 'Edit Content DATA',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Content',
            message: 'Edit Content ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {
            // is_active: false,
        },
        returnModel: false,
    },
    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'delete',
        description:
            'Content Delete, before delete  Check under content is empty ',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Content Delete?',
            message: 'Are you sure you want to delete this Content?',
            okLabel: 'Delete',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },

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
};
