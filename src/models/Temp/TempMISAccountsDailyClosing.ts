import { Table, Model } from 'sequelize-typescript';

@Table({ tableName: 'TempMISAccountsDailyClosing', timestamps: false })
export class TempMISAccountsDailyClosing extends Model {
    // @Column({
    //     type: DataType.INTEGER,
    //     allowNull: false,
    //     primaryKey: true,
    // })
    // account_id: number;
}
