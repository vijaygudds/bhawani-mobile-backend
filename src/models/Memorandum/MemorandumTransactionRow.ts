// transaction.model.ts
import {
    Table,
    Column,
    Model,
    PrimaryKey,
    AutoIncrement,
    ForeignKey,
    CreatedAt,
    BelongsTo,
} from 'sequelize-typescript';
import { MemorandumTransaction } from './MemorandumTransaction';
import Account from '../Account';

@Table({
    tableName: 'memorandum_transactionsrow',
    createdAt: 'created_at',
    updatedAt: false,
})
export class MemorandumTransactionRow extends Model {
    @PrimaryKey
    @AutoIncrement
    @Column
    id: number;

    @ForeignKey(() => MemorandumTransaction)
    @Column
    memorandum_transaction_id: number;

    @BelongsTo(() => MemorandumTransaction, 'memorandum_transaction_id')
    memorandumTransaction: MemorandumTransaction;

    @ForeignKey(() => Account)
    @Column
    account_id: number;

    @BelongsTo(() => Account, 'account_id')
    account: Account;

    @Column
    tax: string;

    @Column({
        defaultValue: 0,
    })
    tax_amount: string;

    @Column
    tax_percentage: string;

    @Column
    tax_narration: string;

    @Column({
        defaultValue: 0,
    })
    amountDr: number;

    @Column({
        defaultValue: 0,
    })
    amountCr: number;

    // @ForeignKey(() => Staff)
    // @Column
    // staff_id: number;

    @CreatedAt
    createdAt: Date;

    @Column({
        defaultValue: 0,
    })
    tax_excluded_amount: string;
}
