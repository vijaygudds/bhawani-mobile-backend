import { Column, HasMany, Model, Table } from 'sequelize-typescript';
import BankBranch from './BankBranch';

@Table({
    tableName: 'bank',
    timestamps: false,
})
export default class Bank extends Model {
    @Column
    name: string;

    @HasMany(() => BankBranch)
    bankBranches: BankBranch[];
}
