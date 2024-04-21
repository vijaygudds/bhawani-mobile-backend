import { Table, Model } from 'sequelize-typescript';

@Table({ tableName: 'TempMISAccountsMonthlyClosing', timestamps: false })
export class TempMISAccountsMonthlyClosing extends Model {
    // @Column({
    //     type: DataType.INTEGER,
    //     allowNull: false,
    //     primaryKey: true,
    // })
    // account_id: number;
}
