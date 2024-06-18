import { Column, Model, Table } from 'sequelize-typescript';

@Table({
    tableName: 'items_stock',
    timestamps: false,
})
export class ItemStock extends Model {
    @Column
    item_id: number;
    @Column
    category_id: number;
    @Column
    branch_id: number;
    @Column
    container_id: number;
    @Column
    container_row_id: number;
    @Column
    staff_id: number;
    @Column
    agent_id: number;
    @Column
    dealer_id: number;
    @Column
    supplier_id: number;
    @Column
    qty: number;
}
