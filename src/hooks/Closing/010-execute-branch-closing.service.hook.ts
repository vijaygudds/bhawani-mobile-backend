import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook, HooksService } from '../../qnatk/src';
import { Op, Transaction } from 'sequelize';
import Closing from '../../models/Closing';
import { UserDTO } from '../../dto/user-token.dto';
import { BranchClosingDTO } from './closing-branch.dto';
import { HelperService } from '../../helper/helper.service';
import { ClosingDailyDTO } from './closing-daily-d-t.o';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../qnatk/src/hooks/base-hook';
import { HookNames } from '../../dto/Hooks';
import { ValidationException } from '../../qnatk/src/Exceptions/ValidationException';
import { BhawaniQnatkControllerService } from '../../bhawani-qnatk-controller.service';
import { EventsGateway } from '../../events/events.gateway';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransaction } from 'src/models/AccountTransaction';
import Branch from 'src/models/Branch';
import { SmsService } from 'src/sms/sms.service';
import { MemorandumTransaction } from 'src/models/Memorandum/MemorandumTransaction';

@Hook(HookNames.BRANCH_CLOSING)
@Injectable()
export class BranchClosingHook extends BaseHook {
    public totalDaysClosed = 0;
    public totalMonthsClosed = 0;
    public totalHalfYearsClosed = 0;
    public totalYearsClosed = 0;

    public lastTransactionId = 0;
    public lastMemorandumTransactionId = 0;

    constructor(
        private helperService: HelperService,
        private qnatkControllerService: BhawaniQnatkControllerService,
        private sequelize: Sequelize,
        private eventsGateway: EventsGateway,
        protected readonly hooksService: HooksService,
        @InjectModel(AccountTransaction)
        private readonly accountTransactionModel: typeof AccountTransaction,
        @InjectModel(MemorandumTransaction)
        private readonly memorandumTransactionModel: typeof MemorandumTransaction,
        @InjectModel(Closing) private readonly closingModel: typeof Closing,
        private smsService: SmsService,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, BranchClosingDTO, UserDTO>,
    ): Promise<any> {
        const closingStart = new Date().getTime();
        let successfulClosings = 0;
        const currentDate = previousData.user.workingDate.toString();

        const lastTransactionId = (
            await this.accountTransactionModel.findOne({
                order: [['id', 'DESC']],
            })
        ).id;
        const lastMemorandumTransactionId = (
            await this.memorandumTransactionModel.findOne({
                order: [['id', 'DESC']],
            })
        ).id;

        this.lastTransactionId = lastTransactionId;
        this.lastMemorandumTransactionId = lastMemorandumTransactionId;

        let autoClosing = false;
        const where = {};
        if (previousData.data.id) {
            where['id'] = previousData.data.id;
            where['closing'] = 'MANUAL';
        } else {
            where['closing'] = 'AUTO';
            autoClosing = true;
        }

        const closingsModels = await this.closingModel.findAll({
            where,
            include: [
                {
                    model: Branch,
                    as: 'branch',
                    where: {
                        PerformClosings: true,
                    },
                },
            ],
        });

        const totalBranches = closingsModels.length;

        const isDryRun = previousData.data.dry_run;

        for (const closing of closingsModels) {
            await this.hooksService.triggerHooks(
                `New_beforeTransaction:Closing:closing`,
                previousData,
                undefined,
            );
            const transaction = await this.sequelize.transaction();
            try {
                await this.doClosing(closing, previousData, transaction);

                if (!isDryRun) {
                    await this.updateCurrentBalance(
                        closing.branch.id,
                        transaction,
                    );
                    await transaction.commit();
                } else {
                    await this.copyTransactionsToTempTables(
                        transaction,
                        closingStart,
                    );
                    throw new ValidationException({
                        ['transaction']: ['Data reverted due to dry run'],
                    });
                }
                successfulClosings++;
            } catch (error) {
                await transaction.rollback();
                if (isDryRun && error instanceof ValidationException) {
                    this.eventsGateway.sendClosingEvent(
                        'Dry run completed. Transaction rolled back.',
                    );
                    return previousData;
                } else {
                    if (autoClosing) {
                        const phoneNumber = '9799476769';
                        const tempId = '1007753412987057993';
                        // const closingMessage = `ERROR: Closing done for ${successfulClosings} / ${totalBranches} branches and got error in ${closing.branch.name} branch on ${currentDate}`;
                        const closingMessage = `ERROR: Closing done for ${successfulClosings} / ${totalBranches} branches and got error in ${closing.branch.name} branch on ${currentDate} For-BCCSLTD.`;
                        const sendSMS = await this.smsService.sendMessage(
                            phoneNumber,
                            closingMessage,
                            tempId,
                        );
                        console.log('sendSMS => ', sendSMS);
                        this.eventsGateway.sendClosingEvent(closingMessage);
                    }
                    throw error;
                }
            }
        }

        const closingEnd = new Date().getTime();
        const totalTime = (closingEnd - closingStart) / 1000;

        if (autoClosing) {
            const phoneNumber = '9799476769';
            const tempId = '1007153882044670564';
            // const successMessage = `SUCCESS: Total ${totalBranches} branches closing done in ${totalTime} seconds on ${currentDate}.`;
            const successMessage = `SUCCESS: Total ${totalBranches} branches closing done in ${totalTime} seconds on ${currentDate}. For -BCCSLTD.`;
            const sendSMS = await this.smsService.sendMessage(
                phoneNumber,
                successMessage,
                tempId,
            );
            console.log('sendSMS => ', sendSMS);
            this.eventsGateway.sendClosingEvent(successMessage);
        }

        this.eventsGateway.sendClosingEvent(
            'Closing completed in ' +
                (closingEnd - closingStart) / 1000 +
                ' seconds, Total Days Closed: ' +
                this.totalDaysClosed +
                ', Total Months Closed: ' +
                this.totalMonthsClosed +
                ', Total Half Years Closed: ' +
                this.totalHalfYearsClosed +
                ', Total Years Closed: ' +
                this.totalYearsClosed,
        );

        return previousData;
    }

    async copyTransactionsToTempTables(transaction, closingStart) {
        this.eventsGateway.sendClosingEvent(
            'Copying transactions to temp tables',
        );

        await this.sequelize.query(
            `
                INSERT INTO TempTransactionTable
                (id, transaction_type_id, staff_id, reference_id, branch_id, voucher_no_original, voucher_no, Narration, created_at, updated_at, invoice_no, is_sale_invoice, is_invoice_cancel, transaction_reference, transaction_reference_type,uuid, transaction_json)
                SELECT
                    t.id,
                    t.transaction_type_id,
                    t.staff_id,
                    t.reference_id,
                    t.branch_id,
                    t.voucher_no_original,
                    t.voucher_no,
                    t.Narration,
                    t.created_at,
                    t.updated_at,
                    t.invoice_no,
                    t.is_sale_invoice,
                    t.is_invoice_cancel,
                    t.transaction_reference,
                    t.transaction_reference_type,
                    t.uuid,
                    JSON_OBJECT(
                        'reference_account', a.AccountNumber,
                        'credit', (
                            SELECT JSON_ARRAYAGG(
                                JSON_OBJECT(
                                    'Account', ac.AccountNumber,
                                    'Amount', tr.amountCr
                                )
                            )
                            FROM transaction_row tr
                            JOIN accounts ac ON tr.account_id = ac.id
                            WHERE tr.transaction_id = t.id AND tr.amountCr > 0
                        ),
                        'debit', (
                            SELECT JSON_ARRAYAGG(
                                JSON_OBJECT(
                                    'Account', ad.AccountNumber,
                                    'Amount', tr.amountDr
                                )
                            )
                            FROM transaction_row tr
                            JOIN accounts ad ON tr.account_id = ad.id
                            WHERE tr.transaction_id = t.id AND tr.amountDr > 0
                        )
                    ) AS transaction_json
                FROM transactions t
                LEFT JOIN transaction_row tr ON t.id = tr.transaction_id
                LEFT JOIN accounts a ON t.reference_id = a.id
                LEFT JOIN accounts ac ON tr.account_id = ac.id AND tr.amountCr > 0
                LEFT JOIN accounts ad ON tr.account_id = ad.id AND tr.amountDr > 0
                WHERE t.id > ${this.lastTransactionId}
                GROUP BY t.id
            `,
            { transaction },
        );

        await this.sequelize.query(
            `INSERT INTO TempTransactionRowTable
                    (id, transaction_type_id,transaction_id, staff_id,account_id, reference_account_id, branch_id,scheme_id,balance_sheet_id,voucher_no,amountDr,amountCr,Narration,side,accounts_in_side,scheme_name,scheme_type,scheme_sub_type, created_at, updated_at, transaction_reference, transaction_reference_type,uuid)
                        SELECT
                                tr.id,
                                tr.transaction_type_id,
                                tr.transaction_id,
                                tr.staff_id,
                                tr.account_id,
                                tr.reference_account_id,
                                tr.branch_id,
                                tr.scheme_id,
                                tr.balance_sheet_id,
                                tr.voucher_no,  
                                tr.amountDr,  
                                tr.amountCr,  
                                tr.Narration,  
                                tr.side,  
                                tr.accounts_in_side,  
                                tr.scheme_name,  
                                tr.scheme_type,   
                                tr.scheme_sub_type, 
                                tr.created_at, 
                                tr.updated_at, 
                                tr.transaction_reference,
                                tr.transaction_reference_type,
                                tr.uuid
                            FROM transaction_row tr
                        WHERE tr.transaction_id > ${this.lastTransactionId};`,
            { transaction },
        );
        /* memorandum Transaction code started */
        await this.sequelize.query(
            `
                INSERT INTO TempMemorandumTransactionTable
                (id, name, memorandum_type, staff_id, branch_id, narration, created_at,transaction_json)
                SELECT
                    mt.id,
                    mt.name,
                    mt.memorandum_type,
                    mt.staff_id,
                    mt.branch_id,
                    mt.narration,
                    mt.created_at,
                    JSON_OBJECT(
                        'name', ad.AccountNumber,
                        'credit', (
                            SELECT JSON_ARRAYAGG(
                                JSON_OBJECT(
                                    'Account', ac.AccountNumber,
                                    'Amount', mtr.amountCr
                                )
                            )
                            FROM memorandum_transactionsrow mtr
                            JOIN accounts ac ON mtr.account_id = ac.id
                            WHERE mtr.memorandum_transaction_id = mt.id AND mtr.amountCr > 0
                        ),
                        'debit', (
                            SELECT JSON_ARRAYAGG(
                                JSON_OBJECT(
                                    'Account', ad.AccountNumber,
                                    'Amount', mtr.amountDr
                                )
                            )
                            FROM memorandum_transactionsrow mtr
                            JOIN accounts ad ON mtr.account_id = ad.id
                            WHERE mtr.memorandum_transaction_id = mt.id AND mtr.amountDr > 0
                        )
                    ) AS transaction_json

                FROM memorandum_transactions mt
                LEFT JOIN memorandum_transactionsrow mtr ON mt.id = mtr.memorandum_transaction_id
                LEFT JOIN accounts ac ON mtr.account_id = ac.id AND mtr.amountCr > 0
                LEFT JOIN accounts ad ON mtr.account_id = ad.id AND mtr.amountDr > 0
                WHERE mt.id > ${this.lastMemorandumTransactionId}
                GROUP BY mt.id
            `,
            { transaction },
        );

        await this.sequelize.query(
            `INSERT INTO TempMemorandumTransactionRowTable
                    (id, memorandum_transaction_id, account_id, tax, tax_amount, tax_percentage, tax_narration, amountDr,amountCr, created_at, tax_excluded_amount)
                        SELECT
                                mtr.id,
                                mtr.memorandum_transaction_id,
                                mtr.account_id,
                                mtr.tax,
                                mtr.tax_amount,
                                mtr.tax_percentage,
                                mtr.tax_narration,
                                mtr.amountDr,  
                                mtr.amountCr,  
                                mtr.created_at, 
                                mtr.tax_excluded_amount
                            FROM memorandum_transactionsrow mtr
                        WHERE mtr.memorandum_transaction_id > ${this.lastMemorandumTransactionId};`,
            { transaction },
        );

        /* memorandum Transaction code Ended */

        const closingEnd = new Date().getTime();

        this.eventsGateway.sendClosingEvent(
            'Dry Closing completed in ' +
                (closingEnd - closingStart) / 1000 +
                ' seconds, Total Days Closed: ' +
                this.totalDaysClosed +
                ', Total Months Closed: ' +
                this.totalMonthsClosed +
                ', Total Half Years Closed: ' +
                this.totalHalfYearsClosed +
                ', Total Years Closed: ' +
                this.totalYearsClosed,
        );
    }

    async updateCurrentBalance(branch_id, transaction) {
        this.eventsGateway.sendClosingEvent(
            'Updating Current Balance, last transaction id: ' +
                this.lastTransactionId,
        );

        const [, metadata]: any = await this.sequelize.query(
            `
            UPDATE accounts a
                JOIN (
                    SELECT 
                        account_id,
                        SUM(amountCr) as totalCr,
                        SUM(amountDr) as totalDr
                    FROM transaction_row
                    WHERE transaction_id > ${this.lastTransactionId}
                    GROUP BY account_id
                ) tr ON a.id = tr.account_id
                SET 
                    a.CurrentBalanceCr = a.CurrentBalanceCr + tr.totalCr,
                    a.CurrentBalanceDr = a.CurrentBalanceDr + tr.totalDr
                    WHERE a.branch_id = ${branch_id};
            `,
            { transaction },
        );

        this.eventsGateway.sendClosingEvent(
            'Number of affected rows for CurrentBalance update: ' +
                metadata.affectedRows,
        );

        console.log('Number of affected rows:', metadata.affectedRows);
    }

    async doClosing(
        branchClosing: Closing,
        previousData: ActionExecuteParams<Closing, BranchClosingDTO, UserDTO>,
        transaction: Transaction,
    ) {
        const branchLastClosingDate = this.helperService.dateSystem(
            branchClosing.daily,
        );
        const todayDate = this.helperService.dateSystem(
            previousData.user.workingDate.getDate(),
        );
        let daysDiff = todayDate.daysDifference(
            branchLastClosingDate.getDate(),
        );

        this.eventsGateway.sendClosingEvent(
            `${branchClosing.branch.name} Starting ======================`,
        );
        if (daysDiff < 1) {
            this.eventsGateway.sendClosingEvent(
                `${branchClosing.branch.name} Already closed for today`,
            );
            return;
        }

        if (branchClosing.closing === 'AUTO' && daysDiff > 1) {
            daysDiff = 1;
            this.eventsGateway.sendClosingEvent(
                `AUTO Closing: Processing only one day (${branchLastClosingDate
                    .addDays(1)
                    .toString()})`,
            );
        }

        const closingAccounts = [
            'DDS',
            'Default',
            'FD',
            'Loan',
            'MIS',
            'RD',
            'Saving',
            // 'Current',
            'General',
        ];

        console.log(
            `today is ${todayDate.toString()} and last closing date is ${branchLastClosingDate.toString()} and days diff is ${daysDiff}`,
        );
        for (let i = 1; i <= daysDiff; i++) {
            const date = branchLastClosingDate.addDays(i);
            this.totalDaysClosed++;
            this.eventsGateway.sendClosingEvent(
                'Branch Closing [Daily] ' + date.toString(),
            );

            const closingData: ClosingDailyDTO = {
                id: branchClosing.id, //closing id
                branch_id: branchClosing.branch.id,
                closing_date: date.toString() + ' 23:59:59',
            };

            // const branchClosing = await this.closingModel.findOne({
            //     where: { branch_id: closingData.branch_id },
            //     transaction,
            // });

            for (const closing of closingAccounts) {
                // start recording time to check later how much time it took to execute this hook
                const start = new Date().getTime();
                console.log('daily closing', date.toString(), closing);
                await this.qnatkControllerService.executeAction<UserDTO>(
                    'Closing',
                    closing + 'DailyClosing',
                    closingData,
                    previousData.user,
                    false,
                    transaction,
                );
                const end = new Date().getTime();

                this.eventsGateway.sendClosingEvent(
                    `|--- ${closing} Done in ${(end - start) / 1000} seconds`,
                );

                console.log('time taken to execute this hook => ', end - start);
            }

            branchClosing.daily = closingData.closing_date;
            await branchClosing.save({ transaction });

            // if date is last day of month then do monthly closing
            if (date.isLastDayOfMonth()) {
                this.totalMonthsClosed++;
                this.eventsGateway.sendClosingEvent(
                    'Branch Closing [Monthly] ' + date.toString(),
                );
                for (const closing of closingAccounts) {
                    const start = new Date().getTime();

                    console.log('== monthly closing', date.toString(), closing);
                    await this.qnatkControllerService.executeAction<UserDTO>(
                        'Closing',
                        closing + 'MonthlyClosing',
                        closingData,
                        previousData.user,
                        false,
                        transaction,
                    );
                    const end = new Date().getTime();
                    this.eventsGateway.sendClosingEvent(
                        `|--- ${closing} Done in ${
                            (end - start) / 1000
                        } seconds`,
                    );

                    console.log(
                        '== time taken to execute this hook => ',
                        end - start,
                    );
                }

                branchClosing.monthly = closingData.closing_date;
                await branchClosing.save({ transaction });
            }

            if (date.isHalfYearDone()) {
                this.totalHalfYearsClosed++;
                this.eventsGateway.sendClosingEvent(
                    'Branch Closing [Half Yearly] ' + date.toString(),
                );
                for (const closing of closingAccounts) {
                    const start = new Date().getTime();

                    console.log(
                        '==== half yearly closing',
                        date.toString(),
                        closing,
                    );
                    await this.qnatkControllerService.executeAction<UserDTO>(
                        'Closing',
                        closing + 'HalfYearlyClosing',
                        closingData,
                        previousData.user,
                        false,
                        transaction,
                    );
                    const end = new Date().getTime();
                    this.eventsGateway.sendClosingEvent(
                        `|--- ${closing} Done in ${
                            (end - start) / 1000
                        } seconds`,
                    );

                    console.log(
                        '==== time taken to execute this hook => ',
                        end - start,
                    );
                }

                branchClosing.halfyearly = closingData.closing_date;
                await branchClosing.save({ transaction });
            }

            if (date.isFinancialYearEnd()) {
                this.totalYearsClosed++;
                this.eventsGateway.sendClosingEvent(
                    'Branch Closing [Yearly] ' + date.toString(),
                );
                for (const closing of closingAccounts) {
                    const start = new Date().getTime();

                    console.log(
                        '====== financial year closing',
                        date.toString(),
                        closing,
                    );
                    await this.qnatkControllerService.executeAction<UserDTO>(
                        'Closing',
                        closing + 'YearlyClosing',
                        closingData,
                        previousData.user,
                        false,
                        transaction,
                    );
                    const end = new Date().getTime();
                    this.eventsGateway.sendClosingEvent(
                        `|--- ${closing} Done in ${
                            (end - start) / 1000
                        } seconds`,
                    );

                    console.log(
                        '====== time taken to execute this hook => ',
                        end - start,
                    );
                }

                branchClosing.yearly = closingData.closing_date;
                await branchClosing.save({ transaction });
            }
        }

        const branchId = branchClosing.branch.id;

        // Fetch the current next_voucher_no from the branch
        const [branchResult] = (await this.sequelize.query(
            `SELECT next_voucher_no FROM branches WHERE id = ${branchId}`,
            { transaction },
        )) as any;
        const nextVoucherNo = branchResult[0].next_voucher_no;

        await this.sequelize.query(
            `
            -- Use the branch's next_voucher_no as the starting point
            SET @next_voucher_number = ${nextVoucherNo};

            -- Update the transactions table for the specified branch_id
            UPDATE transactions t
            SET t.voucher_no = (@next_voucher_number := @next_voucher_number + 1)
            WHERE t.branch_id = ${branchId} AND (t.voucher_no IS NULL OR t.voucher_no = 0)
            ORDER BY t.id;

            -- Update the next_voucher_number in the branch table
            UPDATE branches
            SET next_voucher_no = @next_voucher_number + 1
            WHERE id = ${branchId};
            `,
            { transaction },
        );
    }
}
