import { Table, Model, DataType, Column } from 'sequelize-typescript';

@Table({ tableName: 'TempLoanPremiumUpdate', timestamps: false })
export class TempLoanPremiumUpdateDailyClosing extends Model {
    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        primaryKey: true,
    })
    account_id: number;
}
