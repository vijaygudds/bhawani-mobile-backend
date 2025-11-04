import {
    Table,
    Column,
    Model,
    ForeignKey,
    BelongsTo,
    DataType,
} from 'sequelize-typescript';
import Employee from './Employee';
import EmployeePayrollRun from './EmployeePayrollRun';

@Table({
    tableName: 'xbank_employee_salary_generated',
    createdAt: 'created_at',
    updatedAt: false,
})
export default class EmployeeSalaryGenerated extends Model {
    @ForeignKey(() => EmployeePayrollRun)
    @Column
    payroll_id: number;

    @ForeignKey(() => Employee)
    @Column
    emp_id: number;

    @BelongsTo(() => Employee)
    employee: Employee;

    @BelongsTo(() => EmployeePayrollRun)
    payroll: EmployeePayrollRun;

    @Column(DataType.INTEGER)
    year: number;

    @Column(DataType.TINYINT)
    month: number;

    @Column(DataType.DECIMAL(5, 2))
    paid_days: number;

    @Column(DataType.DECIMAL(12, 2))
    gross_salary: number;

    @Column(DataType.DECIMAL(12, 2))
    pf_wages: number;

    @Column(DataType.DECIMAL(12, 2))
    pf_amount: number;

    @Column(DataType.DECIMAL(12, 2))
    esi_wages: number;

    @Column(DataType.DECIMAL(12, 2))
    esi_amount: number;

    @Column(DataType.DECIMAL(12, 2))
    total_deduction: number;

    @Column(DataType.DECIMAL(12, 2))
    net_salary: number;

    @Column(DataType.JSON)
    slip_json: object;

    @Column(DataType.JSON)
    ecr_json: object;

    @Column({ type: DataType.DATE, defaultValue: DataType.NOW })
    created_at: Date;
}
