import { DataTypes } from 'sequelize';
import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
import { Member } from './Member';
import Agent from './Agent';
//import { Member } from './Member';

@Table({
    tableName: 'agent_guarantors',
    timestamps: false,
})
export default class AgentGuarantor extends Model {
    @ForeignKey(() => Member)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false, // This makes the member_id mandatory
    })
    member_id: number;
    @BelongsTo(() => Member, 'member_id')
    member: Member;

    @ForeignKey(() => Agent)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false, // This makes the member_id mandatory
    })
    agent_id: number;
    @BelongsTo(() => Agent, 'agent_id')
    agent: Agent;
}
