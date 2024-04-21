import { DataTypes } from 'sequelize';
import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
//import { Member } from './Member';

@Table({
    tableName: 'cadres',
    timestamps: false,
})
export default class AgentCadre extends Model {
    @Column
    name: string;

    @Column
    percentage_share: string;
    @Column
    total_crpb: string;
    @Column
    req_under: string;

    @ForeignKey(() => AgentCadre)
    @Column({
        type: DataTypes.INTEGER,
    })
    nextcadre_id: string;

    @BelongsTo(() => AgentCadre, 'nextcadre_id')
    nextCadre: AgentCadre;

    // @HasMany(() => AgentCadre)
    // prevCadre: AgentCadre[];
}
