import { ActionDTO, ActionListDTO } from '../qnatk/src';

export const ClosingActions: ActionListDTO = {
    allClosing: {
        name: 'allClosing',
        mode: 'NoRecord',
        // baseModel: 'Branch',
        label: 'Close All Branches',
        icon: 'add',
        iconColor: 'red',
        description: 'Perform Closing',
        hideInAcl: true,
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Perform closing for this branch',
            message: '...',
            okLabel: 'Do Closing',
            cancelLabel: 'Cancel',
        },
        condition: {
            closing: 'MANUAL',
        },

        returnModel: false,
    },
    closing: {
        name: 'closing',
        mode: 'SingleRecord',
        // baseModel: 'Branch',
        label: 'Close',
        icon: 'add',
        iconColor: 'red',
        description: 'Perform Closing',
        hideInAcl: true,
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Perform closing for this branch',
            message: '...',
            okLabel: 'Do Closing',
            cancelLabel: 'Cancel',
        },
        condition: {
            closing: 'MANUAL',
        },

        returnModel: false,
    },
    DDSDailyClosing: {
        name: 'DDSDailyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    FDDailyClosing: {
        name: 'FDDailyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    RDDailyClosing: {
        name: 'RDDailyClosing',
        loadBy: 'id',
        hideInAcl: true,
    } as ActionDTO,

    MISDailyClosing: {
        name: 'MISDailyClosing',
        loadBy: 'id',
        hideInAcl: true,
    } as ActionDTO,

    SavingDailyClosing: {
        name: 'SavingDailyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    CurrentDailyClosing: {
        name: 'CurrentDailyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    LoanDailyClosing: {
        name: 'LoanDailyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    DefaultDailyClosing: {
        name: 'DefaultDailyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    DDSMonthlyClosing: {
        name: 'DDSMonthlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    FDMonthlyClosing: {
        name: 'FDMonthlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    RDMonthlyClosing: {
        name: 'RDMonthlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    MISMonthlyClosing: {
        name: 'MISMonthlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    SavingMonthlyClosing: {
        name: 'SavingMonthlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    CurrentMonthlyClosing: {
        name: 'CurrentMonthlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    LoanMonthlyClosing: {
        name: 'LoanMonthlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    DefaultMonthlyClosing: {
        name: 'DefaultMonthlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    DDSHalfYearlyClosing: {
        name: 'DDSHalfYearlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    FDHalfYearlyClosing: {
        name: 'FDHalfYearlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    RDHalfYearlyClosing: {
        name: 'RDHalfYearlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    MISHalfYearlyClosing: {
        name: 'MISHalfYearlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    SavingHalfYearlyClosing: {
        name: 'SavingHalfYearlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    CurrentHalfYearlyClosing: {
        name: 'CurrentHalfYearlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    LoanHalfYearlyClosing: {
        name: 'LoanHalfYearlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    DefaultHalfYearlyClosing: {
        name: 'DefaultHalfYearlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    DDSYearlyClosing: {
        name: 'DDSYearlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    FDYearlyClosing: {
        name: 'FDYearlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    RDYearlyClosing: {
        name: 'RDYearlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    MISYearlyClosing: {
        name: 'MISYearlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    SavingYearlyClosing: {
        name: 'SavingYearlyClosing',
        hideInAcl: true,
        loadBy: 'id',
    } as ActionDTO,

    CurrentYearlyClosing: {
        name: 'CurrentYearlyClosing',
        loadBy: 'id',
        hideInAcl: true,
    } as ActionDTO,

    LoanYearlyClosing: {
        name: 'LoanYearlyClosing',
        loadBy: 'id',
        hideInAcl: true,
    } as ActionDTO,

    DefaultYearlyClosing: {
        name: 'DefaultYearlyClosing',
        loadBy: 'id',
        hideInAcl: true,
    } as ActionDTO,
    GeneralDailyClosing: {
        name: 'GeneralDailyClosing',
        loadBy: 'id',
        hideInAcl: true,
    } as ActionDTO,
    GeneralMonthlyClosing: {
        name: 'GeneralMonthlyClosing',
        loadBy: 'id',
        hideInAcl: true,
    } as ActionDTO,
    GeneralHalfYearlyClosing: {
        name: 'GeneralHalfYearlyClosing',
        loadBy: 'id',
        hideInAcl: true,
    } as ActionDTO,
    GeneralYearlyClosing: {
        name: 'GeneralYearlyClosing',
        loadBy: 'id',
        hideInAcl: true,
    } as ActionDTO,
};
