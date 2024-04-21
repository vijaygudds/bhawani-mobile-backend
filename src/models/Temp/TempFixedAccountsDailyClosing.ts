import { Table, Model } from 'sequelize-typescript';

@Table({ tableName: 'TempFixedAccountsDailyClosing', timestamps: false })
export class TempFixedAccountsDailyClosing extends Model {
    // @Column({
    //     type: DataType.INTEGER,
    //     allowNull: false,
    //     primaryKey: true,
    // })
    // account_id: number;
}
