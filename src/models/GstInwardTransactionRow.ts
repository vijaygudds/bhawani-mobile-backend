import { HasMany, Table } from 'sequelize-typescript';
import { AccountTransactionRow } from './AccountTransactionRow';
import { GSTInward } from './GSTInward';

@Table
export default class GstInwardTransactionRow extends AccountTransactionRow {
    @HasMany(() => GSTInward, 'transaction_row_id')
    gstInward: GSTInward[];
}
