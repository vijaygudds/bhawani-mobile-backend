import { ActionListDTO } from '../qnatk/src';

export const DepositAccountExtraActions: ActionListDTO = {
    premature: {
        name: 'premature',
        label: 'premature',
        icon: 'add',
        hideInAcl: true,
        description: 'Premature Amount Deposit in Account',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Premature Amount',
            message: 'Premature Amount Deposit in Account ?',
            cancelLabel: 'Cancel',
            okLabel: 'Premature',
        },
        returnModel: false,
        condition: {},
    },
};
