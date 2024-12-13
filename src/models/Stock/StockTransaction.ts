import {
    BelongsTo,
    Column,
    CreatedAt,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
// import { BelongsTo, DataTypes } from 'sequelize';
import Branch from '../Branch';
import StockTransactionTemplate from './StockTransactionTemplate';
import Container from './Container';
import ContainerRow from './ContainerRow';
import Items from './Items';
import Staff from '../Staff';
import Agent from '../Agent';
import Supplier from '../Memorandum/Supplier';
import { Dealer } from '../Dealer';
import Employee from '../Employee';
import StockSupplier from './StockSupplier';

@Table({
    tableName: 'stocknew_transactions',
    createdAt: 'created_at',
    updatedAt: false,
})
export default class StockTransaction extends Model {
    @ForeignKey(() => Branch)
    @Column
    to_branch_id: number;

    @BelongsTo(() => Branch, 'to_branch_id')
    toBranch: Branch;

    @ForeignKey(() => Branch)
    @Column
    from_branch_id: number;

    @BelongsTo(() => Branch, 'from_branch_id')
    fromBranch: Branch;

    @ForeignKey(() => StockTransactionTemplate)
    @Column
    transaction_template_type_id: number;

    @BelongsTo(() => StockTransactionTemplate, 'transaction_template_type_id')
    TransactionTemplate: StockTransactionTemplate;

    @ForeignKey(() => Employee)
    @Column
    from_staff_id: number;

    @BelongsTo(() => Employee, 'from_staff_id')
    fromStaff: Employee;
    // @ForeignKey(() => Staff)
    // @Column
    // from_staff_id: number;

    // @BelongsTo(() => Staff, 'from_staff_id')
    // fromStaff: Staff;

    @ForeignKey(() => Employee)
    @Column
    to_staff_id: number;

    @BelongsTo(() => Employee, 'to_staff_id')
    toStaff: Employee;
    // @ForeignKey(() => Staff)
    // @Column
    // to_staff_id: number;

    // @BelongsTo(() => Staff, 'to_staff_id')
    // toStaff: Staff;

    @ForeignKey(() => Agent)
    @Column
    from_agent_id: number;

    @BelongsTo(() => Agent, 'from_agent_id')
    fromAgent: Agent;

    @ForeignKey(() => Agent)
    @Column
    to_agent_id: number;

    @BelongsTo(() => Agent, 'to_agent_id')
    toAgent: Agent;

    @ForeignKey(() => StockSupplier)
    @Column
    from_supplier_id: number;

    @BelongsTo(() => StockSupplier, 'from_supplier_id')
    fromSupplier: StockSupplier;

    @ForeignKey(() => StockSupplier)
    @Column
    to_supplier_id: number;

    @BelongsTo(() => StockSupplier, 'to_supplier_id')
    toSupplier: StockSupplier;

    @ForeignKey(() => Dealer)
    @Column
    from_dealer_id: number;

    @BelongsTo(() => Dealer, 'from_dealer_id')
    fromDealer: Dealer;

    @ForeignKey(() => Dealer)
    @Column
    to_dealer_id: number;

    @BelongsTo(() => Dealer, 'to_dealer_id')
    toDealer: Dealer;

    @ForeignKey(() => Container)
    @Column
    from_container_id: number;

    @BelongsTo(() => Container, 'from_container_id')
    fromContainer: Container;

    @ForeignKey(() => Container)
    @Column
    to_container_id: number;

    @BelongsTo(() => Container, 'to_container_id')
    toContainer: Container;

    @ForeignKey(() => ContainerRow)
    @Column
    from_container_row_id: number;

    @BelongsTo(() => ContainerRow, 'from_container_row_id')
    fromContainerRow: ContainerRow;

    @ForeignKey(() => ContainerRow)
    @Column
    to_container_row_id: number;

    @BelongsTo(() => ContainerRow, 'to_container_row_id')
    toContainerRow: ContainerRow;

    @ForeignKey(() => Items)
    @Column
    item_id: number;

    @BelongsTo(() => Items, 'item_id')
    item: Items;

    @Column({ defaultValue: 0 })
    qty: number;

    @Column
    rate: number;

    @Column
    narration: string;

    @CreatedAt
    created_at: Date;
}
