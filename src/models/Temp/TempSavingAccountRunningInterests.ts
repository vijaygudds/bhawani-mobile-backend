import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({ tableName: 'TempSavingAccountRunningInterests', timestamps: false })
export class TempSavingAccountRunningInterests extends Model {
    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        primaryKey: true,
    })
    account_id: number;
}
