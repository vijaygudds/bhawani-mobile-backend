import {
    BelongsTo,
    Column,
    ForeignKey,
    HasMany,
    Model,
    Table,
} from 'sequelize-typescript';
import Branch from './Branch';
import Account from './Account';
import Agent from './Agent';

@Table({
    tableName: 'mos',
    timestamps: false,
})
export default class MoAndRo extends Model {
    @ForeignKey(() => Branch)
    @Column
    branch_id: number;

    @BelongsTo(() => Branch, 'branch_id')
    branch: Branch;

    @Column
    is_active: boolean;
    @Column
    name: string;

    @Column
    is_mo: boolean;
    @Column
    is_ro: boolean;
}
