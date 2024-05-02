import {
    BelongsTo,
    Column,
    ForeignKey,
    HasMany,
    Model,
    Table,
} from 'sequelize-typescript';
import { Member } from './Member';
import AgentCadre from './AgentCadre';
import { DataTypes } from 'sequelize';
import Account from './Account';
import MoAgentAssociation from './MoAgentAssociation';
import Mo from './Mo';
import Branch from './Branch';
import Staff from './Staff';

@Table({
    tableName: 'noclog',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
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
}
