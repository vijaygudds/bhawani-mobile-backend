import {
    BelongsTo,
    Column,
    CreatedAt,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
import { DataTypes } from 'sequelize';
import Agent from './Agent';
import Account from './Account';

@Table({
    tableName: 'agent_tds',
    createdAt: 'created_at',
    updatedAt: false,
})
export default class AgentTDS extends Model {
    @ForeignKey(() => Agent)
    @Column({
        type: DataTypes.INTEGER,
    })
    agent_id: number;

    @BelongsTo(() => Agent, 'agent_id')
    agent: Agent;

    @ForeignKey(() => Account)
    @Column({
        type: DataTypes.INTEGER,
    })
    related_account_id: number;

    @BelongsTo(() => Account, 'related_account_id')
    account: Account;

    @Column({
        type: DataTypes.INTEGER,
    })
    transaction_id: number;
    @Column({
        type: DataTypes.INTEGER,
    })
    total_commission: number;
    @Column({
        type: DataTypes.INTEGER,
    })
    tds: number;
    @Column({
        type: DataTypes.INTEGER,
    })
    net_commission: number;

    @Column({
        type: DataTypes.DECIMAL(10, 2),
    })
    gst: number;
    @CreatedAt
    created_at: Date;

    @Column({
        type: DataTypes.INTEGER,
    })
    account_id: number;
    @Column({
        type: DataTypes.STRING,
    })
    remark: string;
    @Column({
        type: DataTypes.STRING,
    })
    tds_for: string;
    @Column
    member_id: number;
    @Column
    related_branch_id: number;
    @Column
    saving_branch_id: number;
}
