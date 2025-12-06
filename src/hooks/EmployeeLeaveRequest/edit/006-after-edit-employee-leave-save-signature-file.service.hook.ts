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
        // Form se aaya data (OLD data - jo pehle se save tha)
        const oldData = previousData.modelInstance;

        // Database se fetch karo (NEW data - jo update hoga)
        const newData = await EmployeeLeaveRequest.findOne({
            where: { id: oldData.id },
            transaction,
            raw: true,
        });

        // ✅ Only proceed if NEW status is "Approved"
        if (!newData || newData.status !== 'Approved') {
            return previousData;
        }

        const empId = newData.emp_id;

        // Check if OLD status was also "Approved" (Edit case)
        const isEditOfApproved = oldData.status === 'Approved';

        // Check if relevant fields changed
        const hasRelevantChanges =
            oldData.leave_type !== newData.leave_type ||
            Number(oldData.total_days) !== Number(newData.total_days) ||
            new Date(oldData.from_date).getTime() !==
                new Date(newData.from_date).getTime() ||
            new Date(oldData.to_date).getTime() !==
                new Date(newData.to_date).getTime();

        // ==============================================
        // CASE 1: Edit of Approved Request
        // ==============================================
        if (isEditOfApproved && hasRelevantChanges) {
            console.log('🔄 EDIT OF APPROVED REQUEST - ROLLBACK & APPLY');

            // OLD data details (Form data - pehle se save tha)
            const oldYear = new Date(oldData.from_date).getFullYear();
            const oldMonth = new Date(oldData.from_date).getMonth() + 1;
            const oldLeaveType = oldData.leave_type;
            const oldTotalDays = Number(oldData.total_days || 0);

            // NEW data details (Database data - jo update hoga)
            const newYear = new Date(newData.from_date).getFullYear();
            const newMonth = new Date(newData.from_date).getMonth() + 1;
            const newLeaveType = newData.leave_type;
            const newTotalDays = Number(newData.total_days || 0);

            // ==========================================
            // HANDLE BALANCE (Smart approach)
            // ==========================================
            console.log('💰 Processing Balance Changes');

            // Get balance for the year (NO raw: true - get Sequelize instance)
            let balance = await EmployeeLeaveBalance.findOne({
                where: { emp_id: empId, year: oldYear },
                transaction,
            });

            if (!balance) {
                balance = await EmployeeLeaveBalance.create(
                    {
                        emp_id: empId,
                        year: oldYear,
                        pl_balance: 18,
                        sl_balance: 5,
                        cl_balance: 5,
                    },
                    { transaction },
                );
            }

            // Rollback OLD deduction (add back)
            if (oldLeaveType === 'PL') {
                balance.pl_balance = Number(balance.pl_balance) + oldTotalDays;
                balance.changed('pl_balance', true); // Force Sequelize to track change
            } else if (oldLeaveType === 'SL') {
                balance.sl_balance = Number(balance.sl_balance) + oldTotalDays;
                balance.changed('sl_balance', true);
            } else if (oldLeaveType === 'CL') {
                balance.cl_balance = Number(balance.cl_balance) + oldTotalDays;
                balance.changed('cl_balance', true);
            }

            // Check if enough balance available for NEW deduction
            if (newLeaveType !== 'Absent') {
                const available =
                    newLeaveType === 'PL'
                        ? Number(balance.pl_balance)
                        : newLeaveType === 'SL'
                          ? Number(balance.sl_balance)
                          : newLeaveType === 'CL'
                            ? Number(balance.cl_balance)
                            : 0;

                if (newTotalDays > available) {
                    throw new BadRequestException(
                        `Insufficient ${newLeaveType} balance. Available: ${available}, Requested: ${newTotalDays}`,
                    );
                }
            }

            // Apply NEW deduction
            if (newLeaveType === 'PL') {
                balance.pl_balance = Number(balance.pl_balance) - newTotalDays;
                balance.changed('pl_balance', true);
            } else if (newLeaveType === 'SL') {
                balance.sl_balance = Number(balance.sl_balance) - newTotalDays;
                balance.changed('sl_balance', true);
            } else if (newLeaveType === 'CL') {
                balance.cl_balance = Number(balance.cl_balance) - newTotalDays;
                balance.changed('cl_balance', true);
            }
            console.log('📝 FORM DATA (OLD):', {
                id: oldData.id,
                status: oldData.status,
                leave_type: oldData.leave_type,
                total_days: oldData.total_days,
            });
            console.log('💾 DATABASE DATA (NEW):', {
                id: newData?.id,
                status: newData?.status,
                leave_type: newData?.leave_type,
                total_days: newData?.total_days,
            });
            console.log('OLD (Rollback):', {
                oldLeaveType,
                oldTotalDays,
                oldYear,
                oldMonth,
            });
            console.log('NEW (Apply):', {
                newLeaveType,
                newTotalDays,
                newYear,
                newMonth,
            });
            console.log('  Balance BEFORE changes:', {
                pl: balance.pl_balance,
                sl: balance.sl_balance,
                cl: balance.cl_balance,
            });
            await balance.save({ transaction });
            console.log('  Balance AFTER rollback:', {
                pl: balance.pl_balance,
                sl: balance.sl_balance,
                cl: balance.cl_balance,
            });
            console.log('  Balance AFTER new deduction:', {
                pl: balance.pl_balance,
                sl: balance.sl_balance,
                cl: balance.cl_balance,
            });

            // ==========================================
            // HANDLE ENTRY (Smart approach)
            // ==========================================
            console.log('📊 Processing Entry Changes');

            // Get entry for the month (NO raw: true - get Sequelize instance)
            let entry = await EmployeeLeaveEntry.findOne({
                where: { emp_id: empId, year: oldYear, month: oldMonth },
                transaction,
            });

            if (!entry) {
                entry = await EmployeeLeaveEntry.create(
                    {
                        emp_id: empId,
                        year: oldYear,
                        month: oldMonth,
                        pl_used: 0,
                        sl_used: 0,
                        cl_used: 0,
                        lop_days: 0,
                    },
                    { transaction },
                );
            }

            // Rollback OLD usage (subtract)
            if (oldLeaveType === 'PL') {
                entry.pl_used = Number(entry.pl_used) - oldTotalDays;
                entry.changed('pl_used', true); // Force Sequelize to track change
            } else if (oldLeaveType === 'SL') {
                entry.sl_used = Number(entry.sl_used) - oldTotalDays;
                entry.changed('sl_used', true);
            } else if (oldLeaveType === 'CL') {
                entry.cl_used = Number(entry.cl_used) - oldTotalDays;
                entry.changed('cl_used', true);
            } else if (oldLeaveType === 'Absent') {
                entry.lop_days = Number(entry.lop_days) - oldTotalDays;
                entry.changed('lop_days', true);
            }

            // Apply NEW usage (add)
            if (newLeaveType === 'PL') {
                entry.pl_used = Number(entry.pl_used) + newTotalDays;
                entry.changed('pl_used', true);
            } else if (newLeaveType === 'SL') {
                entry.sl_used = Number(entry.sl_used) + newTotalDays;
                entry.changed('sl_used', true);
            } else if (newLeaveType === 'CL') {
                entry.cl_used = Number(entry.cl_used) + newTotalDays;
                entry.changed('cl_used', true);
            } else if (newLeaveType === 'Absent') {
                entry.lop_days = Number(entry.lop_days) + newTotalDays;
                entry.changed('lop_days', true);
            }

            await entry.save({ transaction });

            console.log('  Entry BEFORE changes:', {
                pl_used: entry.pl_used,
                sl_used: entry.sl_used,
                cl_used: entry.cl_used,
                lop_days: entry.lop_days,
            });
            console.log('  Entry AFTER rollback:', {
                pl_used: entry.pl_used,
                sl_used: entry.sl_used,
                cl_used: entry.cl_used,
                lop_days: entry.lop_days,
            });

            console.log('  Entry AFTER new addition:', {
                pl_used: entry.pl_used,
                sl_used: entry.sl_used,
                cl_used: entry.cl_used,
                lop_days: entry.lop_days,
            });

            console.log('✅ EDIT COMPLETE');
            return previousData;
        }

        // If not an edit of approved request, return (no action needed)
        if (!isEditOfApproved) {
            console.log(
                'ℹ️ Not an edit of approved request - No action needed',
            );
            return previousData;
        }

        return previousData;
    }
}
