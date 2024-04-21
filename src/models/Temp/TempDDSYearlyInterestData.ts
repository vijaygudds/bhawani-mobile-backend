import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({ tableName: 'TempDDSYearlyInterestData', timestamps: false })
export class TempDDSYearlyInterestData extends Model {
    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        primaryKey: true,
    })
    id: number;
}
