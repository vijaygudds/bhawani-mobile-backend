import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({ tableName: 'TempDDSMonthlyClosing', timestamps: false })
export class TempDDSMonthlyClosing extends Model {
    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        primaryKey: true,
    })
    id: number;
}
