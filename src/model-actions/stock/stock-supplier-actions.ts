import { ActionListDTO } from 'src/qnatk/src';

export const StockSupplierActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add Supplier, ',
        ui: {
            mode: 'form',
            title: 'Add New Supplier',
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
        description: 'Edit Supplier',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Supplier',
            message: 'Edit Supplier ?',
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
        description: 'Deactivate a Supplier',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Supplier?',
            message: 'Are you sure you want to deactivate this Supplier?',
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
        description: 'Activate a Supplier',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Supplier?',
            message: 'Are you sure you want to deactivate this Supplier?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            is_active: false,
        },
        returnModel: false,
    },
    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'delete',
        description:
            'Supplier Delete, first check all accounts for this  Supplier',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Supplier Staff?',
            message: 'Are you sure you want to delete this Supplier?',
            okLabel: 'Delete',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
    // purchase: {
    //     name: 'purchase',
    //     label: 'Purchase',
    //     icon: 'add',
    //     description: 'Deposit amount in Account',
    //     mode: 'SingleRecord',
    //     loadBy: 'id',
    //     ui: {
    //         mode: 'form',
    //         title: 'Deposit Amount',
    //         message: 'Deposit Amount in Account ?',
    //         cancelLabel: 'Cancel',
    //         okLabel: 'Deposit',
    //     },
    //     returnModel: false,
    //     condition: {},
    // },
};
