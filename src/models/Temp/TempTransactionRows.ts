import { Table, Model } from 'sequelize-typescript';

@Table({ tableName: 'TempTransactionRowTable', timestamps: false })
export class TempTransactionRows extends Model {
    // @Column({
    //     type: DataType.INTEGER,
    //     allowNull: false,
    //     primaryKey: true,
    // })
    // account_id: number;
}
