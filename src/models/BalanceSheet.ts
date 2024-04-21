import { Column, Model, Table } from 'sequelize-typescript';

@Table({
    tableName: 'balance_sheet',
    timestamps: false,
})
export default class BalanceSheet extends Model {
    @Column
    name: string;

    @Column
    positive_side: string;

    @Column
    is_pandl: boolean;

    @Column
    show_sub: string;

    @Column
    subtract_from: string;

    @Column
    order: number;
}
