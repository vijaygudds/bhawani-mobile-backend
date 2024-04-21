import { ActionListDTO } from '../qnatk/src';

export const LegalCaseActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add LegalCase, and create related accounts',
        ui: {
            mode: 'form',
            title: 'Add New LegalCase',
            message: 'Please fill the details',
            okLabel: 'Add',
            cancelLabel: 'Cancel',
        },

        returnModel: false,
    },
    edit: {
        name: 'edit',
        label: 'Edit',
        icon: 'edit',
        description: 'Edit LegalCase',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit LegalCase',
            message: 'Edit LegalCase ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {},
        returnModel: false,
    },
    caseHearing: {
        name: 'caseHearing',
        label: 'Case Hearing',
        icon: 'court',
        description: 'Edit Legal Case Hearing',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Legal Case Hearing',
            message: 'Edit LegalCase Hearing ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {},
        returnModel: false,
    },
};
