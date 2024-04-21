import { Column, Model, Table } from 'sequelize-typescript';

@Table({
    tableName: 'transaction_types',
    createdAt: false,
    updatedAt: false,
})
export default class TransactionType extends Model {
    @Column
    name: string;

    @Column
    FromAC: string;

    @Column
    ToAC: string;

    @Column
    Default_Narration: string;
}
