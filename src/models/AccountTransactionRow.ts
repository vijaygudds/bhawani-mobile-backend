// transaction.model.ts
import {
    Table,
    Column,
    Model,
    PrimaryKey,
    AutoIncrement,
    ForeignKey,
    BelongsTo,
    DataType,
    CreatedAt,
} from 'sequelize-typescript';
import Account from './Account';
import Branch from './Branch';
import Staff from './Staff';
import TransactionType from './TransactionType';
import { AccountTransaction } from './AccountTransaction';
import Scheme from './Scheme';
import BalanceSheet from './BalanceSheet';
import { DataTypes } from 'sequelize';

@Table({
    tableName: 'transaction_row',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
})
export class AccountTransactionRow extends Model {
    @PrimaryKey
    @AutoIncrement
    @Column
    id: number;

    @ForeignKey(() => TransactionType)
    @Column
    transaction_type_id: number;

    @BelongsTo(() => TransactionType, 'transaction_type_id')
    transactionType: TransactionType;

    @ForeignKey(() => AccountTransaction)
    @Column
    transaction_id: number;

    @BelongsTo(() => AccountTransaction, 'transaction_id')
    transaction: AccountTransaction;

    @ForeignKey(() => Account)
    @Column
    account_id: number;

    @BelongsTo(() => Account, 'account_id')
    account: Account;

    @Column({
        defaultValue: 0,
        type: DataType.DECIMAL(20, 3),
        get() {
            const value = this.getDataValue('amountDr');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    amountDr: number;

    @Column({
        defaultValue: 0,
        type: DataType.DECIMAL(20, 3),
        get() {
            const value = this.getDataValue('amountCr');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    amountCr: number;

    @Column
    side: string;

    @ForeignKey(() => Staff)
    @Column
    staff_id: number;
    @BelongsTo(() => Staff, 'staff_id')
    staff: Staff;
    @ForeignKey(() => Account)
    @Column
    reference_account_id: number;

    @BelongsTo(() => Account, 'reference_account_id')
    referenceAccount: Account;

    @ForeignKey(() => Branch)
    @Column
    branch_id: number;

    @BelongsTo(() => Branch, 'branch_id')
    branch: Account;

    @ForeignKey(() => Scheme)
    @Column
    scheme_id: number;

    @BelongsTo(() => Scheme, 'scheme_id')
    scheme: Scheme;

    @ForeignKey(() => BalanceSheet)
    @Column
    balance_sheet_id: number;

    @BelongsTo(() => BalanceSheet, 'balance_sheet_id')
    balance_sheet: BalanceSheet;

    @Column({
        type: DataTypes.DECIMAL(11, 3),
        get() {
            const value = this.getDataValue('voucher_no');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    voucher_no: number;

    @Column
    Narration: string;

    @Column
    uuid: string;

    @Column({
        defaultValue: 0,
    })
    accounts_in_side: number;
    @Column
    transaction_reference: string;
    @Column
    transaction_reference_type: string;
    @CreatedAt
    created_at: Date;
}
