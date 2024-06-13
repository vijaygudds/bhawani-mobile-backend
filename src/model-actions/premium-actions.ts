import { ActionListDTO } from '../qnatk/src';

export const PremiumActions: ActionListDTO = {
    edit: {
        name: 'edit',
        label: 'Edit',
        icon: 'edit',
        description: 'Are You Sure do your want Edit Premium tables?',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Premium Tables',
            message: 'Are You Sure do your want Edit Premium tables ?',
            cancelLabel: 'Cancel',
            okLabel: 'Edit',
        },

        condition: {},
        returnModel: false,
    },
};
