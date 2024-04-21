import { Column, Model, Table } from 'sequelize-typescript';

@Table({
    tableName: 'memorandum_transaction_types',
    createdAt: false,
    updatedAt: false,
})
export default class MemorandumType extends Model {
    @Column
    name: string;

    // @Column
    // FromAC: string;

    // @Column
    // ToAC: string;

    // @Column
    // Default_Narration: string;
}
