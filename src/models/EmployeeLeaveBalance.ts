import {
    Table,
    Column,
    Model,
    ForeignKey,
    BelongsTo,
    DataType,
} from 'sequelize-typescript';
import Employee from './Employee';

@Table({
    tableName: 'xbank_employee_leave_balance',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
})
export default class EmployeeLeaveBalance extends Model {
    @ForeignKey(() => Employee)
    @Column
    emp_id: number;

    @BelongsTo(() => Employee)
    employee: Employee;

    @Column(DataType.INTEGER)
    year: number;

    @Column({ type: DataType.DECIMAL(5, 2), defaultValue: 0 })
    pl_balance: number;

    @Column({ type: DataType.DECIMAL(5, 2), defaultValue: 0 })
    sl_balance: number;

    @Column({ type: DataType.DECIMAL(5, 2), defaultValue: 0 })
    cl_balance: number;
}
