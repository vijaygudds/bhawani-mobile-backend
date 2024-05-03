import {
    BelongsTo,
    Column,
    CreatedAt,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
import { DataTypes } from 'sequelize';
import Staff from './Staff';

@Table({
    tableName: 'xLog',
    createdAt: 'created_at',
    updatedAt: false,
})
export default class xLog extends Model {
    @ForeignKey(() => Staff)
    @Column({
        type: DataTypes.INTEGER,
    })
    staff_id: number;

    @BelongsTo(() => Staff, 'staff_id')
    staff: Staff;

    @Column
    model_class: string;

    @Column({
        type: DataTypes.NUMBER,
        defaultValue: 0,
    })
    pk_id: number;

    @CreatedAt
    created_at: Date;

    @Column
    name: string;

    @Column
    type: string;
}
