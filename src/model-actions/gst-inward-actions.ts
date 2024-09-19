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
};
