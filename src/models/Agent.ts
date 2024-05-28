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
import AgentGuarantor from './AgentGuarantor';

@Table({
    tableName: 'agents',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
})
export default class Agent extends Model {
    @ForeignKey(() => Member)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false,
    })
    member_id: number;

    @BelongsTo(() => Member, 'member_id')
    member: Member;

    @ForeignKey(() => Mo)
    @Column({
        type: DataTypes.INTEGER,
        defaultValue: false,
        // allowNull: false, // This makes the member_id mandatory
    })
    mo_id: number;

    @BelongsTo(() => Mo, 'mo_id')
    mo: Mo;

    @ForeignKey(() => Account)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false,
    })
    account_id: number;
    @BelongsTo(() => Account, 'account_id')
    account: Account;

    @ForeignKey(() => AgentCadre)
    @Column({
        type: DataTypes.INTEGER,
    })
    cadre_id: number;

    @BelongsTo(() => AgentCadre, 'cadre_id')
    cadre: AgentCadre;

    @Column
    ActiveStatus: boolean;

    @Column
    AccountNumber: string;
    @Column
    added_by: string;
    @Column
    username: string;
    @Column
    password: string;

    @Column({
        defaultValue: 0,
    })
    CumulativeBusinessCreditPoints: number;

    @Column({
        defaultValue: 0,
    })
    current_individual_crpb: number;

    @Column
    code_no: number;

    @Column
    isDepositAgent: string;
    @Column
    isRecoveryAgent: string;
    @Column
    isLoanAgent: string;

    @ForeignKey(() => Agent)
    @Column({
        type: DataTypes.INTEGER,
    })
    sponsor_id: number;

    @BelongsTo(() => Agent, 'sponsor_id')
    sponsor: Agent;

    @HasMany(() => Agent, 'sponsor_id')
    children: Agent[];

    @HasMany(() => MoAgentAssociation, 'agent_id')
    agent: MoAgentAssociation[];
    @HasMany(() => AgentGuarantor, 'agent_id')
    agentGuarantors: AgentGuarantor[];
}
