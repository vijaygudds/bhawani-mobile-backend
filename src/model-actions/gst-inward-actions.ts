import { ActionDTO, ActionListDTO } from '../qnatk/src';

export const GSTInwardActions: ActionListDTO = {
    // lets add a new action for undo any such action
    undo: {
        name: 'undo',
        label: 'Undo',
        icon: 'undo',
        description: 'Undo this Transaction   ?',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Undo?',
            message: 'Are you sure you want to Undo?',
            okLabel: 'Undo',
            cancelLabel: 'Cancel',
        },
        returnModel: false,
    },
    getinvoice: {
        name: 'getinvoice',
        label: 'Get Invoice',
        icon: 'edit',
        description: 'Get Invoice DATA',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Get Invoice',
            message: 'Get Invoice ?',
            cancelLabel: 'Cancel',
            okLabel: 'Get Invoice',
        },

        condition: {
            // is_active: false,
        },
        returnModel: false,
    },
};
