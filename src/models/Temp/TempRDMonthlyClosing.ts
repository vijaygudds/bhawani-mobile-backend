import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({ tableName: 'TempRDMonthlyClosing', timestamps: false })
export class TempRDMonthlyClosing extends Model {
    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        primaryKey: true,
    })
    id: number;
}
