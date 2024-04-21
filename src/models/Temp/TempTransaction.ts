import { Table, Model } from 'sequelize-typescript';

@Table({ tableName: 'TempTransactionTable', timestamps: false })
export class TempTransaction extends Model {
    // @Column({
    //     type: DataType.INTEGER,
    //     allowNull: false,
    //     primaryKey: true,
    // })
    // account_id: number;
}
