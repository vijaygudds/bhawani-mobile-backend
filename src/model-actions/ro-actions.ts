import { ActionListDTO } from '../qnatk/src';

export const RoActions: ActionListDTO = {
    // create: {
    //     name: 'create',
    //     mode: 'NoRecord',
    //     label: 'Add New',
    //     icon: 'add',
    //     iconColor: 'red',
    //     description: 'add New MoAndRo',
    //     ui: {
    //         mode: 'form',
    //         title: 'Add New MoAndRo',
    //         message: 'Please fill the details',
    //         okLabel: 'Add',
    //         cancelLabel: 'Cancel',
    //     },

    //     returnModel: false,
    // },
    // edit: {
    //     name: 'edit',
    //     label: 'Edit',
    //     icon: 'edit',
    //     description: 'Edit MoAndRo',
    //     mode: 'SingleRecord',
    //     loadBy: 'id',
    //     ui: {
    //         mode: 'form',
    //         title: 'Edit MoAndRo',
    //         message: 'Edit MoAndRo ?',
    //         cancelLabel: 'Cancel',
    //         okLabel: 'Save',
    //     },

    //     condition: {},
    //     returnModel: false,
    // },
    csvImport: {
        name: 'csvImport',
        label: 'Assign Account',
        icon: 'import_export',
        description: 'CSV Importer',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'CSV Importer',
            message: 'CSV Importer ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },
        condition: {
            is_active: true,
            is_ro: true,
        },
        returnModel: false,
    },
    removeAssociation: {
        name: 'removeAssociation',
        label: 'Remove Association',
        icon: 'delete',
        description: 'Remove Associate Account this Ro ?',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Remove Association',
            message: 'Are you sure you want to Remove this Ro from account? ?',
            okLabel: 'Remove',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
};
