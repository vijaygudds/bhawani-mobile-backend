import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
import Branch from '../Branch';
import ContainerType from './ContainerType';
// import { BelongsTo, DataTypes } from 'sequelize';

@Table({
    tableName: 'stocknew_container',
    timestamps: false,
})
export default class Container extends Model {
    @Column
    name: string;

    @ForeignKey(() => Branch)
    @Column
    branch_id: number;

    @BelongsTo(() => Branch, 'branch_id')
    branch: Branch;

    @ForeignKey(() => ContainerType)
    @Column
    containertype_id: number;

    @BelongsTo(() => ContainerType, 'containertype_id')
    containerType: ContainerType;
}
