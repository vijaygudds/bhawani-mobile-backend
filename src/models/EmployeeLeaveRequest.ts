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
    tableName: 'xbank_employee_leave_request',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
})
export default class EmployeeLeaveRequest extends Model {
    @ForeignKey(() => Employee)
    @Column
    emp_id: number;

    @BelongsTo(() => Employee)
    employee: Employee;

    @Column({
        type: DataType.ENUM('PL', 'SL', 'CL', 'Absent'),
        allowNull: false,
    })
    leave_type: 'PL' | 'SL' | 'CL' | 'Absent';

    @Column(DataType.DATE)
    from_date: Date;

    @Column(DataType.DATE)
    to_date: Date;

    @Column(DataType.DECIMAL(5, 2))
    total_days: number;

    @Column(DataType.STRING)
    reason: string;

    @Column({
        type: DataType.ENUM('Pending', 'Approved', 'Rejected'),
        defaultValue: 'Pending',
    })
    status: 'Pending' | 'Approved' | 'Rejected';

    @Column(DataType.INTEGER)
    approved_by: number;

    @Column(DataType.DATE)
    approved_on: Date;

    @Column(DataType.STRING)
    remarks: string;
    @Column(DataType.BOOLEAN)
    isApplicationPending: boolean;
    @Column
    leave_doc: string;
    @Column
    leave_proof: string;
}
