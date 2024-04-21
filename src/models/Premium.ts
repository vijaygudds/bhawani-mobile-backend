import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
import { DataTypes } from 'sequelize';
import Account from './Account';

@Table({
    tableName: 'premiums',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
})
export default class Premium extends Model {
    @Column({
        defaultValue: 0,
    })
    Paid: number;

    @Column({
        defaultValue: false,
    })
    Skipped: boolean;

    @Column({
        defaultValue: false,
    })
    AgentCommissionSend: boolean;

    @Column({
        defaultValue: null,
        get() {
            const value = this.getDataValue('AgentCommissionPercentage');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    AgentCommissionPercentage: number;

    @Column({
        defaultValue: false,
    })
    AgentCollectionChargesSend: boolean;

    @Column({
        defaultValue: null,
        get() {
            const value = this.getDataValue('AgentCollectionChargesPercentage');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    AgentCollectionChargesPercentage: number;

    @ForeignKey(() => Account)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false, // This makes the account_id mandatory
    })
    account_id: number;

    @BelongsTo(() => Account, 'account_id')
    account: Account;

    @Column({
        allowNull: false,
    })
    Amount: number;

    @Column({
        defaultValue: null,
    })
    PaidOn: Date;

    @Column({
        allowNull: false,
        type: DataTypes.DATEONLY,
    })
    DueDate: Date;

    @Column({
        defaultValue: 0,
    })
    PaneltyCharged: number;
    @Column({
        defaultValue: 0,
    })
    PaneltyPosted: number;
}
