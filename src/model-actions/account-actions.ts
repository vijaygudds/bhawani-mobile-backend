import ShareCertificate from 'src/models/ShareCertificate';
import { ActionDTO, ActionListDTO } from '../qnatk/src';
import { Op } from 'sequelize';

export const AccountActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add new SM Account, and create related transactions',
        ui: {
            mode: 'form',
            title: 'Create New SM Account',
            message: 'Please fill the details',
            okLabel: 'Add',
            cancelLabel: 'Cancel',
        },
        abstract: true,
        returnModel: false,
    },
    edit: {
        name: 'edit',
        label: 'Edit',
        icon: 'edit',
        description: 'Edit SM Account',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit SM Account',
            message: 'Edit SM Account ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },
        abstract: true,
        returnModel: false,
        condition: {},
    },
    branchEdit: {
        name: 'branchEdit',
        label: 'Branch Edit',
        icon: 'edit',
        description: 'Branch Edit Account',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Branch Edit  Account',
            message: 'Branch Edit Account ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },
        abstract: true,
        returnModel: false,
        condition: {},
    },
    deposit: {
        name: 'deposit',
        label: 'Deposit',
        icon: 'add',
        hideInAcl: true,
        description: 'Deposit amount in Account',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Deposit Amount',
            message: 'Deposit Amount in Account ?',
            cancelLabel: 'Cancel',
            okLabel: 'Deposit',
        },
        abstract: true,
        returnModel: false,
        condition: {},
    },
    withdrawal: {
        name: 'withdrawal',
        label: 'Withdrawal',
        icon: 'add',
        hideInAcl: true,
        description: 'Withdrawal amount in Account',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Withdrawal Amount',
            message: 'Withdrawal Amount in Account ?',
            cancelLabel: 'Cancel',
            okLabel: 'Withdrawal',
        },
        abstract: true,
        returnModel: false,
        condition: {},
    },
    jv: {
        name: 'jv',
        label: 'Jv',
        icon: 'add',
        hideInAcl: true,
        description: 'Jv Transaction for Multiple Account amount deposit',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Jv Transaction for Multiple Account',
            message: 'Jv Transaction for Multiple Account ?',
            cancelLabel: 'Cancel',
            okLabel: 'Execute',
        },
        abstract: true,
        returnModel: false,
        condition: {},
    },
    statement: {
        name: 'statement',
        label: 'Statement',
        icon: 'add',
        hideInAcl: true,
        description: 'Account Statement',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Account Statement',
            message: 'Account Statement ?',
            cancelLabel: 'Cancel',
            okLabel: 'Statement',
        },
        abstract: true,
        returnModel: false,
        condition: {
            id: 0, // not visible in any row
        },
    },
    dealerstatement: {
        name: 'dealerstatement',
        label: 'Dealer Statement',
        icon: 'add',
        hideInAcl: true,
        description: 'Dealer Account Statement',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Account Statement',
            message: 'Account Statement ?',
            cancelLabel: 'Cancel',
            okLabel: 'Statement',
        },
        abstract: true,
        returnModel: false,
        condition: {
            id: 0, // not visible in any row
        },
    },
    swaplock: {
        name: 'swaplock',
        label: {
            lock: {
                LockingStatus: false,
            },
            UnLock: {
                LockingStatus: true,
            },
        },
        icon: {
            lock: {
                LockingStatus: false,
            },
            lock_open: {
                LockingStatus: true,
            },
        },
        iconColor: {
            red: {
                LockingStatus: false,
            },
            green: {
                LockingStatus: true,
            },
        },
        description: 'Lock & Unlock Accounts',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Lock & Unlock Accounts',
            message: 'Lock & Unlock Accounts ?',
            cancelLabel: 'Cancel',
            okLabel: 'Lock & Unlock Accounts',
        },
        abstract: true,
        returnModel: false,
        condition: {},
    },
    swapactive: {
        name: 'swapactive',
        label: {
            Active: {
                ActiveStatus: false,
            },
            InActive: {
                ActiveStatus: true,
            },
        },
        icon: {
            unpublished: {
                ActiveStatus: true,
            },
            publish: {
                ActiveStatus: false,
            },
        },
        iconColor: {
            red: {
                ActiveStatus: true,
            },
            green: {
                ActiveStatus: false,
            },
        },
        description: 'Activate & Deactivate Action Perfom on Account',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Active & Deactivate Account?',
            message: 'Are you sure you want to Perfom this Action Account?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            // is_active: true,
        },
        abstract: true,
        returnModel: false,
    },

    swapmature: {
        name: 'swapmature',
        label: 'Mature',
        icon: {
            publish: {
                MaturedStatus: false,
            },
            unpublished: {
                MaturedStatus: true,
            },
        },
        iconColor: {
            red: {
                MaturedStatus: true,
            },
            green: {
                MaturedStatus: false,
            },
        },
        description: 'Mature and UnMature Action perfom on Account',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Mark Mature & UnMature Account?',
            message: 'Are you sure you want to perfom this action  on Account?',
            okLabel: 'Mark Mature',
            cancelLabel: 'Cancel',
        },

        condition: {
            // is_active: true,
        },
        abstract: true,
        returnModel: false,
    },
    removeShareCertificate: {
        name: 'removeShareCertificate',
        label: 'Remove Share Certificate',
        icon: 'delete',

        description: 'Remove Existing Share Certificate Number ',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Remove Share Certificate?',
            message: 'Are you sure you want to Perfom this Action Account?',
            okLabel: 'Remove',
            cancelLabel: 'Cancel',
        },

        condition: {
            account_type: 'SM',
            // shareCertificateNo: { [Op.ne]: null },
        },
        abstract: true,
        returnModel: false,
    },

    documents: {
        name: 'documents',
        label: 'Documents',
        icon: 'add',
        description: 'Manage Documents',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Add Documents',
            message: 'Add Documents ?',
            cancelLabel: 'Cancel',
            okLabel: 'Add Documents',
        },
        abstract: true,
        returnModel: false,
        condition: {},
    },
    renew: {
        name: 'renew',
        label: 'ReNew',
        icon: 'add',
        description: 'ReNew Account',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'ReNew Account',
            message: 'Are you sure do you want to Renew this Account ?',
            cancelLabel: 'Cancel',
            okLabel: 'Renew Account',
        },
        abstract: true,

        returnModel: false,
        condition: {
            ActiveStatus: false,
            MaturedStatus: true,
            LockingStatus: false,
        },
    },
    prematureInfo: {
        name: 'prematureInfo',
        label: 'Premature Info',
        icon: 'add',
        hideInAcl: true,
        description: 'Premature INfo Deposit in Account',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Premature Info',
            message: 'Premature Info Deposit in Account ?',
            cancelLabel: 'Cancel',
            okLabel: 'Premature Info',
        },
        returnModel: false,
        condition: {},
    },
    swapdirty: {
        name: 'swapdirty',
        label: 'Swap Dirty',
        icon: {
            unpublished: {
                is_dirty: false,
            },
            publish: {
                is_dirty: true,
            },
        },
        iconColor: {
            red: {
                is_dirty: true,
            },
            green: {
                is_dirty: false,
            },
        },
        description: 'Dirty Action Perform on Account',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Dirty Account?',
            message: 'Are you sure you want to Perform this Action Account?',
            okLabel: 'Submit',
            cancelLabel: 'Cancel',
        },

        condition: {
            // is_active: true,
        },
        abstract: true,
        returnModel: false,
    },
    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'delete',
        description: 'Remove this Account ?',
        mode: 'SingleRecord',
        loadBy: 'id',
        baseModel: 'Account',
        ui: {
            mode: 'confirmation',
            title: 'Delete Account?',
            message:
                'Are You sure do you want to remove  this Account ?...Before delete check existing entries related to this Account',
            cancelLabel: 'Cancel',
            okLabel: 'Delete',
        },

        condition: {},
        returnModel: false,
    },
    jvImporter: {
        name: 'jvImporter',
        label: 'JV Importer',
        icon: 'import_export',
        description: 'JV Importer',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'JV Importer',
            message: 'JV Importer ?',
            cancelLabel: 'Cancel',
            okLabel: 'Execute JV Importer',
        },
        condition: {},
        returnModel: false,
    },
    updatePremiums: {
        name: 'updatePremiums',
        label: 'updatePremiums',
        icon: 'import_export',
        description: 'updatePremiums',
        mode: 'SingleRecord',
        loadBy: 'id',
        hideInAcl: true,
        ui: {
            mode: 'confirmation',
            title: 'updatePremiums',
            message: 'updatePremiums ?',
            cancelLabel: 'Cancel',
            okLabel: 'Execute Update Premium',
        },
        abstract: true,
        condition: {},
        returnModel: false,
    },
    certificateHistory: {
        name: 'certificateHistory',
        mode: 'SingleRecord',
        label: 'Certificate History',
        icon: 'info',
        iconColor: 'primary',
        description: 'View details',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'View Details for Share Certificate  log',
            message: '...',
            okLabel: '',
            cancelLabel: 'Cancel',
        },
        condition: {},

        returnModel: false,
    },
    accountScheme: {
        name: 'accountScheme',
        label: 'accountScheme',
        icon: 'add',
        description: 'Manage Account Schemes',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Update Account Schemes',
            message: 'Are your sure to want to Update Account Schemes ?',
            cancelLabel: 'Cancel',
            okLabel: 'Update Schemes',
        },
        abstract: true,
        returnModel: false,
        condition: {},
    },
    details: {
        name: 'detail',
        loadBy: 'id',
        abstract: true,
    } as ActionDTO,
};
