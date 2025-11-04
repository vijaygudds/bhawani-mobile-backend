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
    tableName: 'xbank_employee_leave_entry',
    createdAt: 'created_at',
    updatedAt: false,
})
export default class EmployeeLeaveEntry extends Model {
    @ForeignKey(() => Employee)
    @Column
    emp_id: number;

    @BelongsTo(() => Employee)
    employee: Employee;

    @Column(DataType.INTEGER)
    year: number;

    @Column(DataType.INTEGER)
    month: number;

    @Column({ type: DataType.DECIMAL(5, 2), defaultValue: 0 })
    pl_used: number;

    @Column({ type: DataType.DECIMAL(5, 2), defaultValue: 0 })
    sl_used: number;

    @Column({ type: DataType.DECIMAL(5, 2), defaultValue: 0 })
    cl_used: number;

    @Column({ type: DataType.DECIMAL(5, 2), defaultValue: 0 })
    lop_days: number; // loss of pay

    @Column(DataType.STRING)
    remark: string;
}
