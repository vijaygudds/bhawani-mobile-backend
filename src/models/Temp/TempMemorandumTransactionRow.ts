import { Table, Model } from 'sequelize-typescript';

@Table({ tableName: 'TempMemorandumTransactionRowTable', timestamps: false })
export class TempMemorandumTransactionRow extends Model {
    // @Column({
    //     type: DataType.INTEGER,
    //     allowNull: false,
    //     primaryKey: true,
    // })
    // account_id: number;
}
