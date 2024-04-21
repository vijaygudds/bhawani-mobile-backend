import { Table, Model } from 'sequelize-typescript';

@Table({ tableName: 'TempDefaultAccountDepreciations', timestamps: false })
export class TempDefaultAccountDepreciations extends Model {
    // @Column({
    //     type: DataType.INTEGER,
    //     allowNull: false,
    //     primaryKey: true,
    // })
    // cr_account_id: number;
}
