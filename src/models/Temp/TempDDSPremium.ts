import { Table, Model, DataType, Column } from 'sequelize-typescript';

@Table({ tableName: 'TEMP_DDS_PREMIUMS', timestamps: false })
export class TempDDSPremium extends Model {
    // @Column({
    //     type: DataType.INTEGER,
    //     allowNull: false,
    //     primaryKey: true,
    // })
    // account_id: number;
}
