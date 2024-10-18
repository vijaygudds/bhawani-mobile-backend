import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
// import { BelongsTo, DataTypes } from 'sequelize';

@Table({
    tableName: 'stocknew_containertype',
    timestamps: false,
})
export default class ContainerType extends Model {
    @Column
    name: string;

    // @ForeignKey(() => ContainerType)
    // @Column
    // containertype_id: number;

    // @BelongsTo(() => ContainerType, 'containertype_id')
    // containerType: ContainerType;
}
