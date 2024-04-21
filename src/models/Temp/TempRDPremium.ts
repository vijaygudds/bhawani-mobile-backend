import { Table, Model, DataType, Column } from 'sequelize-typescript';

@Table({ tableName: 'TEMP_PREMIUMS', timestamps: false })
export class TempRDPremium extends Model {
    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        primaryKey: true,
    })
    account_id: number;
}
