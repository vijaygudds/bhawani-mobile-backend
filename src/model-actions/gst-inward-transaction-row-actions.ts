import { ActionDTO, ActionListDTO } from '../qnatk/src';

export const GSTInwardTransactionRowActions: ActionListDTO = {
    allow: {
        name: 'allow',
        label: 'Allow',
        icon: 'published',
        description: 'Allow this Transaction   ?',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Allow?',
            message: 'Are you sure you want to Allow?',
            okLabel: 'Allow',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
    disallow: {
        name: 'disallow',
        label: 'DisAllow',
        icon: 'unpublished',
        description: 'DisAllow this Transaction   ?',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Allow?',
            message: 'Are you sure you want to DisAllow?',
            okLabel: 'DisAllow',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
};
