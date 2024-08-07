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

@Hook(HookNames.BRANCH_CLOSING)
@Injectable()
export class BranchClosingHook extends BaseHook {
    public totalDaysClosed = 0;
    public totalMonthsClosed = 0;
    public totalHalfYearsClosed = 0;
    public totalYearsClosed = 0;

    public lastTransactionId = 0;

    constructor(
        private helperService: HelperService,
        private qnatkControllerService: BhawaniQnatkControllerService,
        private sequelize: Sequelize,
        private eventsGateway: EventsGateway,
        protected readonly hooksService: HooksService,
        @InjectModel(AccountTransaction)
        private readonly accountTransactionModel: typeof AccountTransaction,
        @InjectModel(Closing) private readonly closingModel: typeof Closing,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, BranchClosingDTO, UserDTO>,
    ): Promise<any> {
        const closingStart = new Date().getTime();

        const lastTransactionId = (
            await this.accountTransactionModel.findOne({
                order: [['id', 'DESC']],
            })
        ).id;

        this.lastTransactionId = lastTransactionId;

        const where = {
            closing: { [Op.ne]: 'OFF' },
        };
        if (previousData.data.id) {
            where['id'] = previousData.data.id;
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
                    await this.updateCurrentBalance(transaction);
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
            } catch (error) {
                await transaction.rollback();
                if (isDryRun && error instanceof ValidationException) {
                    this.eventsGateway.sendClosingEvent(
                        'Dry run completed. Transaction rolled back.',
                    );
                } else {
                    throw error;
                }
            }

            // Perform DDL operations here if needed
            // For example: await this.sequelize.query('CREATE TABLE ...', { transaction: null });
        }

        const closingEnd = new Date().getTime();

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

        this.eventsGateway.sendClosingEvent(
            'Closing completed in ' + (closingEnd - closingStart) + ' seconds',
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

    async updateCurrentBalance(transaction) {
        // First, let's get the value of @last_transaction_id
        const [results] = await this.sequelize.query(
            `SELECT @last_transaction_id AS last_transaction_id`,
            { transaction },
        );

        console.log('Value of @last_transaction_id:', results[0]);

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
                    a.CurrentBalanceDr = a.CurrentBalanceDr + tr.totalDr;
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
        const currentFinancialStartDate = this.helperService
            .dateSystem(previousData.user.workingDate.getDate())
            .getFinancialYear('start');

        const branchLastClosingDate = this.helperService.dateSystem(
            branchClosing.daily,
        );
        const todayDate = this.helperService.dateSystem(
            previousData.user.workingDate.getDate(),
        );
        const daysDiff = todayDate.daysDifference(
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

        await this.sequelize.query(
            `
                -- Get the last voucher number for the specified branch_id
                SET @last_voucher_number = (
                    SELECT COALESCE(MAX(voucher_no), 0)
                    FROM transactions
                    WHERE branch_id = ${branchId} AND created_at >= '${currentFinancialStartDate}'
                );

                -- Get the maximum ID for transactions that have a defined voucher number (not null or zero) for the specified branch_id
                SET @last_transaction_id = (
                    SELECT COALESCE(MAX(id), 0)
                    FROM transactions
                    WHERE branch_id = ${branchId} AND voucher_no IS NOT NULL AND voucher_no != 0
                );

                -- Initialize the session variable for the voucher increment
                SET @voucher_increment = 0;

                -- Update the transactions table for the specified branch_id and transactions with ID greater than the last transaction ID
                UPDATE transactions t
                JOIN (
                    SELECT t1.id,
                        @voucher_increment := @voucher_increment + 1 AS new_voucher_number
                    FROM transactions t1
                    WHERE t1.branch_id = ${branchId} AND t1.id > @last_transaction_id AND (t1.voucher_no IS NULL OR t1.voucher_no = 0)
                    ORDER BY t1.id
                ) AS t2 ON t.id = t2.id
                SET t.voucher_no = @last_voucher_number + t2.new_voucher_number
                WHERE t.branch_id = ${branchId} AND t.id > @last_transaction_id AND (t.voucher_no IS NULL OR t.voucher_no = 0);


                -- Update the next_voucher_number in the branch table
                UPDATE branches
                SET next_voucher_no = @last_voucher_number + @voucher_increment + 1
                WHERE id = ${branchId};

                `,
            { transaction },
        );
    }
}
