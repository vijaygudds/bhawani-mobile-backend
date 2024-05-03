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

// Define a TypeScript interface for the JSON structure of the `name` field
interface NameRecord {
    [key: string]: {
        from: string;
        to: string;
    };
}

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
        type: DataTypes.INTEGER,
        defaultValue: 0,
    })
    pk_id: number;

    @CreatedAt
    created_at: Date;

    @Column(DataTypes.JSON) // JSON column type for MySQL
    name: NameRecord; // Use 'any' type if storing various structures

    @Column
    type: string;
}
