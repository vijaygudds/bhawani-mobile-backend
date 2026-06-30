import {
    AllowNull,
    BelongsTo,
    Column,
    ForeignKey,
    HasMany,
    Model,
    Table,
} from 'sequelize-typescript';
import Branch from './Branch';
import Staff from './Staff';
import EmployeeLeaveRequest from './EmployeeLeaveRequest';
import EmployeeLeaveEntry from './EmployeeLeaveEntry';
import EmployeeLeaveBalance from './EmployeeLeaveBalance';
import EmployeeSalaryInput from './EmployeeSalaryInput';
import EmployeeSalaryGenerated from './EmployeeSalaryGenerate';

@Table({
    tableName: 'xbank_employees',
    timestamps: false,
})
export default class Employee extends Model {
    @ForeignKey(() => Branch)
    @Column
    branch_id: number;

    @BelongsTo(() => Branch, 'branch_id')
    branch: Branch;
    @ForeignKey(() => Staff)
    @Column
    staff_id: number;

    @BelongsTo(() => Staff, 'staff_id')
    staff: Staff;

    @Column
    employee_image_photo: string;
    @Column
    employee_image_signature: string;
    @Column
    name: string;
    @Column
    emp_code: number;
    @Column
    designation: string;
    @Column
    department: string;
    @Column
    DOB: Date;
    @Column
    date_of_joining: Date;
    @Column({ allowNull: true })
    date_of_leaving: Date;
    @Column
    effective_cl_date: Date;
    @Column
    experince: string;
    @Column
    prev_company: string;
    @Column
    prev_department: string;
    @Column
    prev_leaving_company_date: Date;
    @Column
    leaving_resion: string;
    @Column
    father_name: string;
    @Column
    mother_name: string;
    @Column
    marital_status: string;
    @Column
    contact_no: string;
    @Column
    email_id: string;
    @Column
    permanent_address: string;
    @Column
    present_address: string;
    @Column
    pf_no: string;
    @Column
    pf_nominee: string;
    @Column
    esi_no: string;
    @Column
    esi_nominee: string;
    @Column
    pan_no: string;
    @Column
    driving_licence_no: string;
    @Column
    validity_of_driving_licence: string;
    @Column
    bank_name: string;
    @Column
    bank_account_no: string;
    @Column
    paymemt_mode: string;
    @Column
    pf_deduct: string;
    @Column
    employee_status: string;
    @Column
    basic_salary: string;
    @Column
    other_allowance: string;
    @Column
    society_contri: string;
    @Column
    net_payable: string;
    @Column
    net_salary: string;
    @Column
    relation_with_nominee: string;
    @Column
    last_qualification: string;
    @Column
    pf_joining_date: string;
    @Column
    agreement_date: string;
    @Column
    emergency_no: string;
    @Column
    opening_cl: string;
    @Column
    is_active: boolean;
    @Column
    AdharNumber: string;
    @Column
    relation: string;
    @Column
    remark: string;
    @Column
    UAN_No: number;
    @Column
    title: string;
    @Column
    ctc_salary?: number;
    @Column
    pf_salary?: number;
    // @Column
    // is_givenNOC?: boolean;
    // @Column
    // is_givenSecurityAmount?: boolean;
    // @Column
    // nocGivenDate?: Date;
    // @Column
    // SecurityAmountGivenDate?: Date;

    @HasMany(() => EmployeeLeaveRequest)
    leaveRequest: EmployeeLeaveRequest[];
    @HasMany(() => EmployeeLeaveEntry)
    leaveEntry: EmployeeLeaveEntry[];
    @HasMany(() => EmployeeLeaveBalance)
    leaveBalance: EmployeeLeaveBalance[];
    @HasMany(() => EmployeeSalaryInput)
    salaryInput: EmployeeSalaryInput[];
    @HasMany(() => EmployeeSalaryGenerated)
    salaryGen: EmployeeSalaryGenerated[];
}
