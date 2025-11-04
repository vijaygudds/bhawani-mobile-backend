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
    tableName: 'xbank_employee_salary_input',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
})
export default class EmployeeSalaryInput extends Model {
    @ForeignKey(() => Employee)
    @Column
    emp_id: number;

    @BelongsTo(() => Employee)
    employee: Employee;

    @Column(DataType.INTEGER)
    year: number;

    @Column(DataType.INTEGER)
    month: number;

    @Column(DataType.INTEGER)
    total_days: number;

    @Column(DataType.DECIMAL(5, 2))
    paid_days: number;

    @Column(DataType.DECIMAL(10, 2))
    deduction: number;

    @Column(DataType.STRING)
    remark: string;
}
