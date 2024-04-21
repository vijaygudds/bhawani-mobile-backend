import { Table, Model } from 'sequelize-typescript';

@Table({ tableName: 'TempSBCAAccountsHalfYearlyInterest', timestamps: false })
export class TempSBCAAccountsHalfYearlyInterest extends Model {
    // @Column({
    //     type: DataType.INTEGER,
    //     allowNull: false,
    //     primaryKey: true,
    // })
    // account_id: number;
}
