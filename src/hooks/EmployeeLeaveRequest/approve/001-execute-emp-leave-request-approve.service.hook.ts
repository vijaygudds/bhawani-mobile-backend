import { Injectable, BadRequestException } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ActionExecuteParams } from 'src/qnatk/src';
import EmployeeLeaveRequest from 'src/models/EmployeeLeaveRequest';
import EmployeeLeaveEntry from 'src/models/EmployeeLeaveEntry';
import EmployeeLeaveBalance from 'src/models/EmployeeLeaveBalance';

@Injectable()
export class ExecuteEmployeeLeaveRequestApprovedHook extends BaseHook {
    async execute(
        previousData: ActionExecuteParams<EmployeeLeaveRequest>,
        transaction: Transaction,
    ): Promise<any> {
        const request = previousData.modelInstance;
        const empId = request.emp_id;
        const year = new Date(request.from_date).getFullYear();
        const month = new Date(request.from_date).getMonth() + 1;
        const leaveType = request.leave_type; // 'PL', 'SL', 'CL', 'Absent'
        const totalDays = Number(request.total_days || 0);
        console.log(
            'previousData.user.workingDate',
            previousData.user.workingDate.toString(),
        );
        // throw new Error('test');
        // find or create leave balance
        let balance = await EmployeeLeaveBalance.findOne({
            where: { emp_id: empId, year },
            transaction,
        });

        if (!balance) {
            balance = await EmployeeLeaveBalance.create(
                {
                    emp_id: empId,
                    year,
                    pl_balance: 18,
                    sl_balance: 5,
                    cl_balance: 5,
                },
                { transaction },
            );
        }

        // validate balance before deduction
        const available =
            leaveType === 'PL'
                ? balance.pl_balance
                : leaveType === 'SL'
                  ? balance.sl_balance
                  : leaveType === 'CL'
                    ? balance.cl_balance
                    : 0;

        if (leaveType !== 'Absent' && totalDays > available) {
            throw new BadRequestException(
                `Insufficient ${leaveType} balance. Available: ${available}, Requested: ${totalDays}`,
            );
        }

        // deduct from balance
        if (leaveType !== 'Absent') {
            if (leaveType === 'PL') balance.pl_balance -= totalDays;
            if (leaveType === 'SL') balance.sl_balance -= totalDays;
            if (leaveType === 'CL') balance.cl_balance -= totalDays;
            await balance.save({ transaction });
        }

        // find or create monthly entry
        let entry = await EmployeeLeaveEntry.findOne({
            where: { emp_id: empId, year, month },
            transaction,
        });

        if (!entry) {
            entry = await EmployeeLeaveEntry.create(
                {
                    emp_id: empId,
                    year,
                    month,
                    pl_used: 0,
                    sl_used: 0,
                    cl_used: 0,
                    lop_days: 0,
                },
                { transaction },
            );
        }

        // ensure safe numeric defaults
        entry.pl_used = Number(entry.pl_used) || 0;
        entry.sl_used = Number(entry.sl_used) || 0;
        entry.cl_used = Number(entry.cl_used) || 0;
        entry.lop_days = Number(entry.lop_days) || 0;

        // update respective leave count
        if (leaveType === 'PL') entry.pl_used += totalDays;
        else if (leaveType === 'SL') entry.sl_used += totalDays;
        else if (leaveType === 'CL') entry.cl_used += totalDays;
        else if (leaveType === 'Absent') entry.lop_days += totalDays;

        await entry.save({ transaction });

        // mark request approved
        request.isApplicationPending = previousData.data.isApplicationPending;
        request.remarks = previousData.data.remarks;
        request.status = 'Approved';
        request.approved_by = previousData.user.id;
        request.approved_on = previousData.user.workingDate.toString();
        await request.save({ transaction });

        return previousData;
    }
}
