import { Table, Model } from 'sequelize-typescript';

@Table({ tableName: 'TempFixedAccountsMonthlyClosing', timestamps: false })
export class TempFixedAccountsMonthlyClosing extends Model {
    // @Column({
    //     type: DataType.INTEGER,
    //     allowNull: false,
    //     primaryKey: true,
    // })
    // account_id: number;
}
