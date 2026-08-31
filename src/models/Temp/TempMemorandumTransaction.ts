import { Table, Model } from 'sequelize-typescript';

@Table({ tableName: 'TempMemorandumTransactionTable', timestamps: false })
export class TempMemorandumTransaction extends Model {
    // @Column({
    //     type: DataType.INTEGER,
    //     allowNull: false,
    //     primaryKey: true,
    // })
    // account_id: number;
}
