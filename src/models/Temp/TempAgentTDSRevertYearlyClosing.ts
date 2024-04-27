import { Table, Model } from 'sequelize-typescript';

@Table({ tableName: 'TempAgentTDSRevertYearlyClosing', timestamps: false })
export class TempAgentTDSRevertYearlyClosing extends Model {
    // @Column({
    //     type: DataType.INTEGER,
    //     allowNull: false,
    //     primaryKey: true,
    // })
    // account_id: number;
}
