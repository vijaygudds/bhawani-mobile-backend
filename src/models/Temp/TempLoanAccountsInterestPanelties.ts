import { Table, Model } from 'sequelize-typescript';

@Table({ tableName: 'TempLoanAccountsInterestPanelties', timestamps: false })
export class TempLoanAccountsInterestPanelties extends Model {
    // @Column({
    //     type: DataType.INTEGER,
    //     allowNull: false,
    //     primaryKey: true,
    // })
    // account_id: number;
}
