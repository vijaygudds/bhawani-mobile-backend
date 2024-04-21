import { ActionListDTO } from '../qnatk/src';

export const PendingLoanAccountExtraActions: ActionListDTO = {
    approve: {
        name: 'approve',
        mode: 'SingleRecord',
        label: 'Approve',
        icon: 'add',
        iconColor: 'red',
        description: 'Approve Loan Account',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Approve Loan Account',
            message: 'Please fill the details',
            okLabel: 'Approve',
            cancelLabel: 'Cancel',
        },
        condition: {
            is_approved: false,
        },

        returnModel: true,
    },
};
