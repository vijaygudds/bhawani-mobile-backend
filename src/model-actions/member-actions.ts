import { ActionDTO, ActionListDTO } from '../qnatk/src';

export const MemberActions: ActionListDTO = {
    create: {
        name: 'create',
        mode: 'NoRecord',
        label: 'Add New',
        icon: 'add',
        iconColor: 'red',
        description: 'add members, and create related accounts',
        ui: {
            mode: 'form',
            title: 'Add New Member',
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
        description: 'Edit Member',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Edit Member',
            message: 'Edit Member ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {
            is_active: true,
        },
        returnModel: false,
    },
    limitedEdit: {
        name: 'limitedEdit',
        label: 'Limited Edit',
        icon: 'edit',
        description: 'Limited Edit Member',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Limited Edit Member',
            message: 'Limited Edit Member ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {
            is_active: true,
        },
        returnModel: false,
    },
    customEdit: {
        name: 'customEdit',
        label: 'Custom Edit',
        icon: 'edit',
        description: 'Custom Edit Member',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Custom Edit Member',
            message: 'Custom Edit Member ?',
            cancelLabel: 'Cancel',
            okLabel: 'Save',
        },

        condition: {
            is_active: true,
        },
        returnModel: false,
    },
    delete: {
        name: 'delete',
        label: 'Delete',
        icon: 'delete',
        description: 'Delete Member',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Delete Member',
            message: 'Delete Member ?',
            cancelLabel: 'Cancel',
            okLabel: 'Delete',
        },

        condition: {},
        returnModel: false,
    },
    deactivate: {
        name: 'deactivate',
        label: 'Deactivate',
        icon: 'unpublished',
        description:
            'Deactivate a member, so he cannot open any new account, old accounts will keep working',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Deactivate Member?',
            message: 'Are you sure you want to deactivate this member?',
            okLabel: 'Deactivate',
            cancelLabel: 'Cancel',
        },

        condition: {
            is_active: true,
        },
        returnModel: false,
    },
    activate: {
        name: 'activate',
        label: 'Activate',
        icon: 'published',
        description:
            'Active a member, so he open any new account, old accounts will keep working',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Activate Member?',
            message: 'Are you sure you want to Activate this member?',
            okLabel: 'Activate',
            cancelLabel: 'Cancel',
        },

        condition: {
            is_active: false,
        },
        returnModel: false,
    },
    defaulter: {
        name: 'defaulter',
        label: 'Defaulter/Normal',
        icon: 'published',
        description: 'Mark Member is Defaulter or Normal',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Defaulter / Normal  Member?',
            message: 'Are you sure you want to Defaulter / Normal this member?',
            okLabel: 'Activate',
            cancelLabel: 'Cancel',
        },

        condition: {},
        returnModel: false,
    },
    markDeath: {
        name: 'markDeath',
        label: 'Mark Death',
        icon: 'unpublished',
        description:
            'Mark Death a member, so he cannot open any new account, old accounts will be DeActivated',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'confirmation',
            title: 'Mark Death Member?',
            message: 'Are you sure you want to Mark Death this member?',
            okLabel: 'Mark Death',
            cancelLabel: 'Cancel',
        },

        condition: {
            is_active: true,
        },
        returnModel: false,
    },
    // blacklist: {
    //     name: 'blacklist',
    //     label: 'Blacklist',
    //     icon: 'block',
    //     iconColor: 'red',
    //     description:
    //         'Deactivate a member, and stop his all current accounts in freeze to be operated.',
    //     mode: 'SingleRecord',
    //     ui: {
    //         mode: 'confirmation',
    //         title: 'Blacklist Member?',
    //         message: 'Are you sure you want to blacklist this member?',
    //         okLabel: 'Blacklist',
    //         cancelLabel: 'Cancel',
    //     },
    //     loadBy: 'id',

    //     condition: {
    //         is_active: false,
    //     },
    //     returnModel: false,
    // },

    changeSmAccount: {
        name: 'changeSmAccount',
        label: 'Change SM Account',
        icon: 'change_circle',
        description:
            'changes the SM account of a member, so he can operate his account from a different SM account',
        mode: 'SingleRecord',
        loadBy: 'id',
        ui: {
            mode: 'form',
            title: 'Change SM Account',
            message: 'Change SM Account ?',
            cancelLabel: 'Cancel',
            okLabel: 'Change',
        },

        condition: {},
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
    details: {
        name: 'details',
        loadBy: 'id',
    } as ActionDTO,
};
