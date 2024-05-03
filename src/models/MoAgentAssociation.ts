import {
    BelongsTo,
    Column,
    ForeignKey,
    HasMany,
    Model,
    Table,
} from 'sequelize-typescript';
import { DataTypes } from 'sequelize';
import Account from './Account';
import MoAndRo from './MoAndRo';
import Agent from './Agent';

@Table({
    tableName: 'mo_agent_association',
    timestamps: false,
})
export default class MoAgentAssociation extends Model {
    @ForeignKey(() => MoAndRo)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false,
    })
    mo_id: number;

    @BelongsTo(() => MoAndRo, 'mo_id')
    moandro: MoAndRo;

    @ForeignKey(() => Agent)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false,
    })
    agent_id: number;

    @BelongsTo(() => Agent, 'agent_id')
    agent: Agent;

    @Column
    from_date: Date;

    @Column
    _to_date: Date;
    @Column
    type: string;
}
