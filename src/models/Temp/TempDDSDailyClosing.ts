import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({ tableName: 'TempDDSDailyClosing', timestamps: false })
export class TempDDSDailyClosing extends Model {
    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        primaryKey: true,
    })
    id: number;
}
