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
    HasMany,
} from 'sequelize-typescript';

// import MemorandumType from './MemorandumType';
import Staff from '../Staff';
import Branch from '../Branch';
import { MemorandumTransactionRow } from './MemorandumTransactionRow';

@Table({
    tableName: 'memorandum_transactions',
    createdAt: 'created_at',
    updatedAt: false,
})
export class MemorandumTransaction extends Model<MemorandumTransaction> {
    @PrimaryKey
    @AutoIncrement
    @Column
    id: number;

    // @ForeignKey(() => MemorandumType)
    // transaction_type_id: number;

    // @BelongsTo(() => MemorandumType, 'transaction_type_id')
    // memorandumType: MemorandumType;

    @ForeignKey(() => Staff)
    @Column
    staff_id: number;

    @BelongsTo(() => Staff, 'staff_id')
    staff: Staff;
    // @ForeignKey(() => Account)
    // @Column
    // reference_id: number;

    // @BelongsTo(() => Account, 'reference_id')
    // referenceAccount: Account;

    @ForeignKey(() => Branch)
    @Column
    branch_id: number;

    @BelongsTo(() => Branch, 'branch_id')
    branch: Branch;

    @Column
    name: number;

    @Column
    memorandum_type: string;

    @Column
    narration: string;

    @CreatedAt
    created_at: Date;

    @HasMany(() => MemorandumTransactionRow)
    memoTR: MemorandumTransactionRow[];
    // Associations, Scopes, etc.
}
