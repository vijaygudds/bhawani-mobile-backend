import { Column, DefaultScope, Model, Table } from 'sequelize-typescript';
@DefaultScope(() => ({
    where: {
        type: 'Supplier',
    },
}))
@Table({
    tableName: 'stocknew_members',
    timestamps: false,
})
export default class StockSupplier extends Model {
    @Column
    is_active: boolean;

    @Column
    branch_id: number;
    @Column
    name: string;
    @Column
    address: string;
    @Column
    ph_no: string;
    @Column
    type: string;
}
