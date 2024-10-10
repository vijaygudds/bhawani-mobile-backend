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
import { AccountTransaction } from './AccountTransaction';

@Table({
    tableName: 'transaction_request',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
})
export class AccountTransactionRequest extends Model<AccountTransactionRequest> {
    @PrimaryKey
    @AutoIncrement
    @Column
    id: number;

    @ForeignKey(() => Staff)
    @Column
    staff_id: number;
    @BelongsTo(() => Staff, 'staff_id')
    requestStaff: Staff;

    @Column
    executed_by_id: number;
    @BelongsTo(() => Staff, 'executed_by_id')
    executedBy: Staff;

    @ForeignKey(() => AccountTransaction)
    @Column
    transaction_id: number;

    @BelongsTo(() => AccountTransaction, 'transaction_id')
    relatedTransaction: AccountTransaction;
    @Column({ type: DataTypes.DECIMAL(11, 3) })
    voucher_no: number;

    @Column
    reason: string;
    @Column
    status: string;
    @Column
    request_type: string;

    @Column
    uuid: string;

    @CreatedAt
    created_at: Date;

    @UpdatedAt
    updated_at: Date;

    @Column
    related_request: string;
    @Column
    transaction_json: string;
}
