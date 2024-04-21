import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({ tableName: 'TempRDDailyClosing', timestamps: false })
export class TempRDDailyClosing extends Model {
    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        primaryKey: true,
    })
    id: number;
}
