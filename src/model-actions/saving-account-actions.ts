import { ActionListDTO } from '../qnatk/src';

export const SavingAccountExtraActions: ActionListDTO = {
    conveyance: {
        name: 'conveyance',
        label: 'conveyance',
        hideInAcl: true,
        icon: 'add',
        description: 'Conveyance Amount Deposit in Account',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Conveyance Amount',
            message: 'Conveyance Amount Deposit in Account ?',
            cancelLabel: 'Cancel',
            okLabel: 'conveyance',
        },
        returnModel: false,
        condition: {},
    },
    fuel: {
        name: 'fuel',
        label: 'fuel',
        hideInAcl: true,
        icon: 'add',
        description: 'Fuel Amount Deposit in Account',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'fuel Amount',
            message: 'Fuel Amount Deposit in Account ?',
            cancelLabel: 'Cancel',
            okLabel: 'fuel',
        },
        returnModel: false,
        condition: {},
    },
};
