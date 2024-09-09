import {
    Table,
    Column,
    Model,
    PrimaryKey,
    AutoIncrement,
    DataType,
    ForeignKey,
    BelongsTo,
} from 'sequelize-typescript';
import GstInwardTransactionRow from './GstInwardTransactionRow';

@Table({
    tableName: 'transaction_gst_inward',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
})
export class GSTInward extends Model {
    @PrimaryKey
    @AutoIncrement
    @Column
    id: number;

    @Column
    transaction_type_id: number;

    @ForeignKey(() => GstInwardTransactionRow)
    @Column
    transaction_row_id: number;

    @BelongsTo(() => GstInwardTransactionRow, 'transaction_row_id')
    transactionRow: GstInwardTransactionRow;

    @Column
    transaction_id: number;
    @Column
    account_id: number;
    @Column
    supplier_id: number;

    @Column({
        defaultValue: 0,
        type: DataType.DECIMAL(20, 3),
        get() {
            const value = this.getDataValue('taxable_amount');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    taxable_amount: number;
    @Column({
        defaultValue: 0,
        type: DataType.DECIMAL(20, 3),
        get() {
            const value = this.getDataValue('cgst');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    cgst: number;
    @Column({
        defaultValue: 0,
        type: DataType.DECIMAL(20, 3),
        get() {
            const value = this.getDataValue('sgst');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    sgst: number;
    @Column({
        defaultValue: 0,
        type: DataType.DECIMAL(20, 3),
        get() {
            const value = this.getDataValue('igst');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    igst: number;

    @Column({
        defaultValue: 0,
        type: DataType.DECIMAL(20, 3),
        get() {
            const value = this.getDataValue('total_gst');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    total_gst: number;
    @Column({
        defaultValue: 0,
        type: DataType.DECIMAL(20, 3),
        get() {
            const value = this.getDataValue('total_amount');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    total_amount: number;

    @Column
    transaction_created_at: string;

    @Column
    branch_id: number;

    @Column
    scheme_id: number;

    @Column
    balance_sheet_id: number;
    @Column
    invoice_no: number;
    @Column
    Narration: string;
    @Column
    status: string;
    @Column
    tax_rate: string;
    @Column
    allow_date: string;
}
