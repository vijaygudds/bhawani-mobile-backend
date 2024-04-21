import { Column, Model, Table } from 'sequelize-typescript';
import { DataTypes } from 'sequelize';

@Table({
    tableName: 'stocknew_transactiontemplate',
    timestamps: false,
})
export default class StockTransactionTemplate extends Model {
    @Column
    name: string;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    from_branch: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    always_from_current_branch: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    from_supplier: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    from_staff: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    from_agent: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    from_dealer: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    from_container: boolean;

    @Column
    from_container_types: string;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    from_container_row: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    from_default_container_row: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: true })
    check_from_qty: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    to_branch: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    always_to_current_branch: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    to_supplier: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    to_staff: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    to_agent: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    to_dealer: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    to_container: boolean;

    @Column
    to_container_types: string;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    to_container_row: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    to_default_container_row: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: true })
    items: boolean;

    @Column
    item_categories: string;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: true })
    qty: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: false })
    rate: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: true })
    narration: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: true })
    subtract_qty_from: boolean;

    @Column({ type: DataTypes.BOOLEAN, defaultValue: true })
    add_qty_to: boolean;
    @Column({ type: DataTypes.BOOLEAN, defaultValue: true })
    add_qty_to_person: boolean;

    @Column
    allowed_to_accesslevel: string;
}
