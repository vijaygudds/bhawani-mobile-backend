import { Table, Model } from 'sequelize-typescript';

@Table({ tableName: 'TempSBCAAccountsDailyClosing', timestamps: false })
export class TempSBCAAccountsDailyClosing extends Model {
    // @Column({
    //     type: DataType.INTEGER,
    //     allowNull: false,
    //     primaryKey: true,
    // })
    // account_id: number;
}
