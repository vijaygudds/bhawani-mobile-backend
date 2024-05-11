import { ActionListDTO } from '../qnatk/src';

export const PendingLoanAccountExtraActions: ActionListDTO = {
    reject: {
        name: 'reject',
        mode: 'SingleRecord',
        label: 'Reject',
        icon: 'add',
        iconColor: 'red',
        description: 'Reject Loan Account',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Reject Loan Account',
            message: 'Are you sure you want to reject this loan account',
            okLabel: 'Reject',
            cancelLabel: 'Cancel',
        },
        condition: {
            is_approved: false,
        },

        returnModel: true,
    },
    approve: {
        name: 'approve',
        mode: 'SingleRecord',
        label: 'Approve',
        icon: 'add',
        iconColor: 'green',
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
