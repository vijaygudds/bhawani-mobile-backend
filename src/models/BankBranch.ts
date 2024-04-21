import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
import Bank from './Bank';

@Table({
    tableName: 'bank_branches',
    timestamps: false,
})
export default class BankBranch extends Model {
    @Column
    name: string;

    @Column
    IFSC: string;

    @ForeignKey(() => Bank)
    @Column
    bank_id: number;

    @BelongsTo(() => Bank, 'bank_id')
    bank: Bank;
}
