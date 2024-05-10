import {
    BelongsTo,
    Column,
    ForeignKey,
    HasMany,
    Model,
    Table,
} from 'sequelize-typescript';
import Account from './Account';
import TeleCaller from './TeleCaller';
import { DataTypes } from 'sequelize';

@Table({
    tableName: 'telecaller_account_history',
    timestamps: false,
})
export default class TeleCallerAccountHistory extends Model {
    @ForeignKey(() => TeleCaller)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false,
    })
    telecaller_id: number;

    @BelongsTo(() => TeleCaller, 'telecaller_id')
    teleCaller: TeleCaller;

    @ForeignKey(() => Account)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false,
    })
    account_id: number;
    @BelongsTo(() => Account, 'account_id')
    account: Account;

    @Column
    from_date: Date;

    @Column
    final_to_date: Date;
    @Column
    emi: number;
}
