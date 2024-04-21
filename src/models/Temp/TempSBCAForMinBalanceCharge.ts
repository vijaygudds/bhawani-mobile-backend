import { Table, Model } from 'sequelize-typescript';

@Table({ tableName: 'TempSBCAForMinBalanceCharge', timestamps: false })
export class TempSBCAForMinBalanceCharge extends Model {
    // @Column({
    //     type: DataType.INTEGER,
    //     allowNull: false,
    //     primaryKey: true,
    // })
    // account_id: number;
}
