import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
import Container from './Container';
// import { BelongsTo, DataTypes } from 'sequelize';

@Table({
    tableName: 'stocknew_containerrow',
    timestamps: false,
})
export default class ContainerRow extends Model {
    @Column
    name: string;
    @Column({ defaultValue: false })
    is_default: boolean;

    @ForeignKey(() => Container)
    @Column
    container_id: number;

    @BelongsTo(() => Container, 'container_id')
    container: Container;
}
