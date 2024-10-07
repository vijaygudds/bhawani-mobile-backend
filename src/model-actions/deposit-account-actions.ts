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
    jointmember: {
        name: 'jointmember',
        label: 'Joint Member',
        icon: 'add',
        hideInAcl: true,
        description: 'Joint Member ON Deposit  Account',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Joint Member',
            message: 'Joint Member ON Deposit  Account ?',
            cancelLabel: 'Cancel',
            okLabel: 'Premature',
        },
        returnModel: false,
        condition: {
            ModeOfOperation: 'Joint',
        },
    },
};
