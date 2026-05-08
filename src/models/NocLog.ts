import {
    BelongsTo,
    Column,
    CreatedAt,
    ForeignKey,
    HasMany,
    Model,
    Scopes,
    Table,
} from 'sequelize-typescript';
import { DataTypes, literal, Op } from 'sequelize';
import Account from './Account';
import Branch from './Branch';
import Staff from './Staff';
@Scopes(() => ({
    nocNotMadeDueTo: {
        where: {
            is_noc_not_made: true,
            is_dispatch_to_customer: false,
        },
    },
    nocHoldDueTo: {
        where: {
            is_noc_hold: true,
            is_dispatch_to_customer: false,
        },
    },
    nocLyingInBranch: {
        where: {
            is_dispatch_to_customer: false,
            is_return: false,
            received_by_id: {
                [Op.ne]: null,
            },
        },
    },
    nocDispatched: {
        where: {
            is_dispatch_to_customer: true,
        },
    },
    nocReturnByBranch: {
        where: {
            is_return: true,
        },
    },
    // nocReturnReceivedByHO: {
    //     where: literal(`
    //         is_return_received = true AND
    //         (return_received_at IS NULL OR
    //          return_received_at <= (
    //            SELECT MIN(send_at)
    //            FROM noclog AS other_noc
    //            WHERE other_noc.accounts_id = NocLog.accounts_id
    //            AND other_noc.id != NocLog.id
    //          )
    //         )
    //     `),
    // },

    nocReturnReceivedByHO: {
        where: literal(`
            is_return_received = true
            AND (
                /* Include rows where return_received_at is NULL */
                return_received_at IS NULL
                OR (
                    /* Include rows where no subsequent send_at exists */
                    return_received_at IS NOT NULL
                    AND NOT EXISTS (
                        SELECT 1
                        FROM noclog AS other_noc
                        WHERE other_noc.accounts_id = NocLog.accounts_id
                          AND other_noc.id != NocLog.id
                          AND other_noc.send_at > NocLog.return_received_at
                    )
                )
            )
        `),
    },
}))
@Table({
    tableName: 'noclog',
    createdAt: 'created_at',
    updatedAt: false,
})
export default class NocLog extends Model {
    @ForeignKey(() => Account)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false,
    })
    accounts_id: number;

    @BelongsTo(() => Account, 'accounts_id')
    account: Account;

    @ForeignKey(() => Branch)
    @Column({
        type: DataTypes.INTEGER,
    })
    from_branch_id: number;

    @BelongsTo(() => Branch, 'from_branch_id')
    from_branch: Branch;

    @ForeignKey(() => Branch)
    @Column({
        type: DataTypes.INTEGER,
    })
    to_branch_id: number;

    @BelongsTo(() => Branch, 'to_branch_id')
    to_branch: Branch;

    @ForeignKey(() => Staff)
    @Column({
        type: DataTypes.INTEGER,
    })
    created_by_id: number;

    @BelongsTo(() => Staff, 'created_by_id')
    created_by: Staff;
    @ForeignKey(() => Staff)
    @Column({
        type: DataTypes.INTEGER,
    })
    request_by_id: number;

    @BelongsTo(() => Staff, 'request_by_id')
    request_by: Staff;

    @ForeignKey(() => Staff)
    @Column({
        type: DataTypes.INTEGER,
    })
    received_by_id: number;

    @BelongsTo(() => Staff, 'received_by_id')
    received_by: Staff;

    @ForeignKey(() => Staff)
    @Column({
        type: DataTypes.INTEGER,
    })
    dispatch_by_id: number;

    @BelongsTo(() => Staff, 'dispatch_by_id')
    dispatch_by: Staff;

    @ForeignKey(() => Staff)
    @Column({
        type: DataTypes.INTEGER,
    })
    return_by_id: number;

    @BelongsTo(() => Staff, 'return_by_id')
    return_by: Staff;

    @ForeignKey(() => Staff)
    @Column({
        type: DataTypes.INTEGER,
    })
    return_received_by_id: number;

    @BelongsTo(() => Staff, 'return_received_by_id')
    return_received_by: Staff;

    @Column({
        type: DataTypes.DATE,
    })
    noc_letter_received_on: Date;

    @Column({
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
    })
    send_at: Date;

    @Column
    send_narration: string;

    @Column({
        type: DataTypes.DATE,
    })
    received_at: Date;

    @Column
    received_narration: string;

    @Column({
        type: DataTypes.BOOLEAN,
        defaultValue: false,
    })
    is_dispatch_to_customer: boolean;

    @Column
    dispatch_narration: string;

    @Column({
        type: DataTypes.DATE,
    })
    dispatch_at: Date;

    @Column({
        type: DataTypes.BOOLEAN,
        defaultValue: false,
    })
    is_return: boolean;

    @Column({
        type: DataTypes.DATE,
    })
    return_at: Date;

    @Column
    return_narration: string;

    @Column
    return_received_narration: string;

    @Column({
        type: DataTypes.BOOLEAN,
        defaultValue: false,
    })
    is_noc_not_made: boolean;

    @Column
    noc_not_made_due_to: string;

    @Column({
        type: DataTypes.BOOLEAN,
        defaultValue: false,
    })
    is_noc_hold: boolean;

    @Column
    noc_hold_due_to: string;
    @Column
    is_return_received: boolean;
    @Column({
        type: DataTypes.DATE,
    })
    return_received_at: Date;

    @Column
    created_narration: string;
    @Column
    dispatchNumber: number;
    @CreatedAt
    created_at: Date;
}
