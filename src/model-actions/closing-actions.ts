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
        loadBy: 'id',
    } as ActionDTO,

    FDDailyClosing: {
        name: 'FDDailyClosing',
        loadBy: 'id',
    } as ActionDTO,

    RDDailyClosing: {
        name: 'RDDailyClosing',
        loadBy: 'id',
    } as ActionDTO,

    MISDailyClosing: {
        name: 'MISDailyClosing',
        loadBy: 'id',
    } as ActionDTO,

    SavingDailyClosing: {
        name: 'SavingDailyClosing',
        loadBy: 'id',
    } as ActionDTO,

    CurrentDailyClosing: {
        name: 'CurrentDailyClosing',
        loadBy: 'id',
    } as ActionDTO,

    LoanDailyClosing: {
        name: 'LoanDailyClosing',
        loadBy: 'id',
    } as ActionDTO,

    DefaultDailyClosing: {
        name: 'DefaultDailyClosing',
        loadBy: 'id',
    } as ActionDTO,

    DDSMonthlyClosing: {
        name: 'DDSMonthlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    FDMonthlyClosing: {
        name: 'FDMonthlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    RDMonthlyClosing: {
        name: 'RDMonthlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    MISMonthlyClosing: {
        name: 'MISMonthlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    SavingMonthlyClosing: {
        name: 'SavingMonthlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    CurrentMonthlyClosing: {
        name: 'CurrentMonthlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    LoanMonthlyClosing: {
        name: 'LoanMonthlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    DefaultMonthlyClosing: {
        name: 'DefaultMonthlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    DDSHalfYearlyClosing: {
        name: 'DDSHalfYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    FDHalfYearlyClosing: {
        name: 'FDHalfYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    RDHalfYearlyClosing: {
        name: 'RDHalfYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    MISHalfYearlyClosing: {
        name: 'MISHalfYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    SavingHalfYearlyClosing: {
        name: 'SavingHalfYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    CurrentHalfYearlyClosing: {
        name: 'CurrentHalfYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    LoanHalfYearlyClosing: {
        name: 'LoanHalfYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    DefaultHalfYearlyClosing: {
        name: 'DefaultHalfYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    DDSYearlyClosing: {
        name: 'DDSYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    FDYearlyClosing: {
        name: 'FDYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    RDYearlyClosing: {
        name: 'RDYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    MISYearlyClosing: {
        name: 'MISYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    SavingYearlyClosing: {
        name: 'SavingYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    CurrentYearlyClosing: {
        name: 'CurrentYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    LoanYearlyClosing: {
        name: 'LoanYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,

    DefaultYearlyClosing: {
        name: 'DefaultYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,
    GeneralDailyClosing: {
        name: 'GeneralDailyClosing',
        loadBy: 'id',
    } as ActionDTO,
    GeneralMonthlyClosing: {
        name: 'GeneralMonthlyClosing',
        loadBy: 'id',
    } as ActionDTO,
    GeneralHalfYearlyClosing: {
        name: 'GeneralHalfYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,
    GeneralYearlyClosing: {
        name: 'GeneralYearlyClosing',
        loadBy: 'id',
    } as ActionDTO,
};
