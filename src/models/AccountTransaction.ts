// transaction.model.ts
import {
    Table,
    Column,
    Model,
    PrimaryKey,
    AutoIncrement,
    ForeignKey,
    CreatedAt,
    UpdatedAt,
    BelongsTo,
    HasMany,
} from 'sequelize-typescript';
import Account from './Account';
import Branch from './Branch';
import Staff from './Staff';
import TransactionType from './TransactionType';
import { DataTypes } from 'sequelize';
import { AccountTransactionRow } from './AccountTransactionRow';

@Table({
    tableName: 'transactions',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
})
export class AccountTransaction extends Model<AccountTransaction> {
    @PrimaryKey
    @AutoIncrement
    @Column
    id: number;

    @ForeignKey(() => TransactionType)
    transaction_type_id: number;

    @BelongsTo(() => TransactionType, 'transaction_type_id')
    transactionType: TransactionType;

    @ForeignKey(() => Staff)
    @Column
    staff_id: number;
    @BelongsTo(() => Staff, 'staff_id')
    staff: Staff;

    @ForeignKey(() => Account)
    @Column
    reference_id: number;
    @Column
    invoice_no: number;
    @Column
    is_sale_invoice: boolean;
    @Column
    is_invoice_cancel: boolean;

    @BelongsTo(() => Account, 'reference_id')
    referenceAccount: Account;

    @ForeignKey(() => Branch)
    @Column
    branch_id: number;

    @BelongsTo(() => Branch, 'branch_id')
    branch: Branch;

    @Column({
        type: DataTypes.DECIMAL(11, 3),
        get() {
            const value = this.getDataValue('voucher_no');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    voucher_no: number;

    @Column
    voucher_no_original: number;

    @Column
    narration: string;
    @Column
    transaction_reference: string;
    @Column
    transaction_reference_type: string;

    @Column
    uuid: string;

    @CreatedAt
    created_at: Date;

    @UpdatedAt
    updated_at: Date;

    @HasMany(() => AccountTransactionRow, 'transaction_id')
    transactionRows: AccountTransactionRow[];

    // Associations, Scopes, etc.
    @Column
    receipt_image: string;
    @Column
    ReceiptPrinted: boolean;
    @Column
    receipt_date: string;
    @Column
    SaleInvoiceNo: number;
}
