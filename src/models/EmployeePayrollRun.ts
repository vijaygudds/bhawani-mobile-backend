import { Table, Column, Model, DataType, HasMany } from 'sequelize-typescript';
import EmployeeSalaryGenerated from './EmployeeSalaryGenerate';

@Table({
    tableName: 'payroll_run',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
})
export default class EmployeePayrollRun extends Model {
    @Column({
        type: DataType.TINYINT,
        allowNull: false,
    })
    month: number; // 1–12 (January–December)

    @Column({
        type: DataType.INTEGER,
        allowNull: false,
    })
    year: number;

    @Column({
        type: DataType.ENUM('draft', 'processed', 'locked'),
        defaultValue: 'draft',
    })
    status: string;

    @Column({
        type: DataType.DATE,
        allowNull: true,
    })
    processed_at: Date;

    @HasMany(() => EmployeeSalaryGenerated)
    generated_salaries: EmployeeSalaryGenerated[];

    // @Column({
    //     type: DataType.DATE,
    //     defaultValue: DataType.NOW,
    // })
    // created_at: Date;
}
