import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({ tableName: 'TempRDYearlyInterestData', timestamps: false })
export class TempRDYearlyInterestData extends Model {
    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        primaryKey: true,
    })
    id: number;
}
