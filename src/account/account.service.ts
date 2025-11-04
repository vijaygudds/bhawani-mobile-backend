import { Global, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import Account from '../models/Account';
import Branch from '../models/Branch';
import { Op, Transaction } from 'sequelize';
import { ValidationException } from '../qnatk/src/Exceptions/ValidationException';
import { AccountTransactionRow } from '../models/AccountTransactionRow';
import Premium from '../models/Premium';
import { HelperService } from '../helper/helper.service';
import { UserDTO } from 'src/dto/user-token.dto';
import {
    CASH_ACCOUNT,
    SPACE,
    TRA_CONVEYANCE_CHARGES,
    TRA_FOR_CLOSE_CHARGE,
    TRA_FUEL_CHARGES,
    TRA_PENALTY_AMOUNT_RECEIVED,
} from 'src/dto/constants';
import { TransactionService } from 'src/transaction/transaction.service';
import Scheme from 'src/models/Scheme';
import { DebitOrCreditInfo } from '../transaction/transaction-context';
import { MyDate } from 'src/helper/my-date';
import { AccountTransaction } from 'src/models/AccountTransaction';

@Global()
@Injectable()
export class AccountService {
    constructor(
        @InjectModel(Scheme) private schemeModel: typeof Scheme,
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(Branch) private branchModel: typeof Branch,
        @InjectModel(AccountTransactionRow)
        private accountTransactionRowModel: typeof AccountTransactionRow,
        @InjectModel(Premium) private premiumModel: typeof Premium,
        private readonly helperService: HelperService,
        private transactionService: TransactionService,
        @InjectModel(AccountTransactionRow)
        private transactionRowModel: typeof AccountTransactionRow,
        @InjectModel(AccountTransaction)
        private accountTraModel: typeof AccountTransaction,
    ) {}

    async getAccountById(id: number, transaction: Transaction) {
        return await this.accountModel.findOne({
            where: { id },
            transaction,
        });
    }

    async getAccountByAccountNumber(
        AccountNumber: string,
        transaction: Transaction,
        throwException: boolean = true,
    ) {
        const account = await this.accountModel.findOne({
            where: { AccountNumber },
            transaction,
        });
        if (!account && throwException)
            throw new ValidationException({
                AccountNumber: [`${AccountNumber} not Found`],
            });
        // throw new Error(AccountNumber + ' not Found');
        return account;
    }

    async getNewAccountNumber(
        branchId: number,
        account_type: string,
        AccountCode: string,
        transaction?: Transaction,
    ) {
        let branchCode = '';

        const where = {
            account_type,
            DefaultAC: 0,
        };

        if (branchId > 0) {
            const branch = await this.branchModel.findOne({
                where: { id: branchId },
                transaction,
            });
            branchCode = branch.Code;
            console.log('branchCode===', branchCode);
            where['branch_id'] = branchId;
        }
        const account = await this.accountModel.findOne({
            where,
            order: [['id', 'DESC']],
            transaction,
        });
        let accountNumber = '0';
        if (account) {
            accountNumber = account.AccountNumber;
            // throw new Error(
            //     'Account not found for Branch_id = ' +
            //         branchId +
            //         ' account type = ' +
            //         account_type +
            //         ' Account Code = ' +
            //         AccountCode,
            // );
        }
        //     get the number part from the account number which might be like UDRSM1232

        console.log('Branch Code   =>', branchCode);
        console.log('Account Number  =>', accountNumber);

        const numberPart = accountNumber.replace(/\D/g, '');
        const newNumber = parseInt(numberPart) + 1;

        // validate if newNumber is a valid number if not throw error
        if (isNaN(newNumber)) {
            throw new ValidationException({
                AccountNumber: [
                    `New Account number is not a valid number "${accountNumber}", [Old AccountNumber] "${accountNumber}"`,
                ],
            });
        }

        return branchCode + AccountCode + newNumber;
    }

    public async getAccountBalanceAsOfDate(
        account: Account,
        asOfDate: string,
        side: 'Dr' | 'Cr',
        transaction?: Transaction,
    ): Promise<number> {
        const transaction_sum: number =
            await this.accountTransactionRowModel.sum('amount' + side, {
                where: {
                    account_id: account.id,
                    created_at: {
                        [Op.lte]: asOfDate,
                    },
                },
                transaction,
            });

        return transaction_sum + account['OpeningBalance' + side];
    }

    public async getTransactionSumBetweenDates(
        account: Account,
        startDate: string,
        endDate: string,
        side: 'Dr' | 'Cr',
        transaction_types: number[] = [],
        transaction?: Transaction,
    ) {
        const transaction_sum = await this.accountTransactionRowModel.sum(
            'amount' + side,
            {
                where: {
                    account_id: account.id,
                    created_at: {
                        [Op.gte]: startDate,
                        [Op.lt]: this.helperService
                            .dateSystem(endDate)
                            .addDays(1)
                            .toString(),
                    },
                    transaction_type_id: transaction_types.length
                        ? transaction_types
                        : undefined,
                },
                transaction,
            },
        );

        return transaction_types.length
            ? (transaction_sum ?? 0) + account['OpeningBalance' + side]
            : transaction_sum ?? 0;
    }

    public async getDuePremiums(account: Account, asOnDate: string) {
        return await this.premiumModel.count({
            where: {
                account_id: account.id,
                PaidOn: null,
                DueDate: {
                    [Op.lt]: this.helperService
                        .dateSystem(asOnDate)
                        .addDays(1)
                        .toString(),
                },
            },
        });
    }
    public async getPaidPremiumsCount(
        account: Account,
        asOnDate: string,
        transaction: Transaction,
    ) {
        const whereClause: any = {
            account_id: account.id,
            PaidOn: { [Op.ne]: null },
        };

        if (asOnDate) {
            whereClause.DueDate = {
                [Op.lt]: asOnDate,
            };
        }

        return await this.premiumModel.count({
            where: whereClause,
            transaction,
        });
    }
    // public async getPaidPremiumsCount(
    //     account: Account,
    //     asOnDate: string,
    //     transaction: Transaction,
    // ) {
    //     // console.log(
    //     //     'helper date===> ',
    //     //     this.helperService.dateSystem(asOnDate).addDays(1).toString(),
    //     // );
    //     return await this.premiumModel.count({
    //         where: {
    //             account_id: account.id,
    //             PaidOn: { [Op.ne]: null },
    //             DueDate: {
    //                 [Op.lt]: asOnDate,
    //                 // [Op.lt]: this.helperService
    //                 //     .dateSystem(asOnDate)
    //                 //     .addDays(1)
    //                 //     .toString(),
    //             },
    //         },
    //         transaction,
    //     });
    // }
    public async forCloseTransaction(
        amount: number,
        narration: string | null = null,
        amountFromAccount: Account,
        user: UserDTO,
        // inBranch: Branch,
        transaction?: Transaction,
    ) /* : Promise<number> */ {
        if (!amountFromAccount) {
            throw new Error('Account must be loaded before Depositing amount');
        }

        // const debitAccount = await this.getAccountById(amountFromAccount.id, transaction);
        const branchCode = (await amountFromAccount.$get('branch')).Code;
        const creditAccount = await this.getAccountByAccountNumber(
            branchCode + SPACE + 'For Closed',
            transaction,
        );
        console.log('creditAccount===-> ', creditAccount);
        if (!narration) {
            console.log('narration ===-> ', narration.length);
            narration =
                'Pre Closer Interest Received in' +
                SPACE +
                amountFromAccount.AccountNumber;
        }
        // throw new Error('jlkjfsdjl');
        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_FOR_CLOSE_CHARGE,
            ),
            user.branch_id,
            narration,
            user.workingDate.toString(false),
            user.id,
            false,
            transaction,
            user.id,
        );

        await trans.addDebitAccount(amountFromAccount.AccountNumber, amount);
        await trans.addCreditAccount(creditAccount.AccountNumber, amount);

        await trans.execute();
        // return trans.id;
    }
    public async conveyance(
        staffName: string,
        amount: number,
        narration: string,
        creditAccount: Account,
        user: UserDTO,
        transaction?: Transaction,
    ) /* : Promise<number> */ {
        if (!creditAccount) throw new Error('Account Not Found');
        // const branchCode = (await creditAccount.$get('branch')).Code;
        const branchCode = user.branch.Code;
        let debitAccount = await this.getAccountByAccountNumber(
            branchCode + SPACE + 'CONVEYANCE EXPENSES',
            transaction,
            false,
        );
        if (!debitAccount) {
            const scheme = await this.schemeModel.findOne({
                where: { name: 'indirect expenses' },
            });
            debitAccount = await this.accountModel.create(
                {
                    // memberId: this.getDefaultMember(currentBranch),
                    memberId: 1,
                    schemeId: scheme.id,
                    branch: user.branch.id,
                    AccountNumber: branchCode + SPACE + 'CONVEYANCE EXPENSES',
                    DefaultAC: 1,
                    Group: 'Conveyance Expenses',
                    PAndLGroup: 'Conveyance Expenses',
                },
                {
                    transaction,
                },
            );
        }
        if (!narration) narration = 'Conveyance Amount paid to ';

        narration = narration + SPACE + staffName;
        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_CONVEYANCE_CHARGES,
            ),
            user.branch_id,
            narration,
            user.workingDate.toString(false),
            user.id,
            false,
            transaction,
            creditAccount.id,
        );

        await trans.addDebitAccount(debitAccount.AccountNumber, amount);
        await trans.addCreditAccount(creditAccount.AccountNumber, amount);
        console.log('narration =>', narration);
        console.log('debit Account =>', debitAccount.AccountNumber);
        await trans.execute();
    }
    public async fuel(
        staffName: string,
        amount: number,
        narration: string,
        creditAccount: Account,
        user: UserDTO,
        type: string,
        vehicleNo: string,
        transaction?: Transaction,
    ) /* : Promise<number> */ {
        console.log('debitAccount fuel===');
        if (!creditAccount) throw new Error('Account Not Found');
        let branchAccountNumber = '';
        // const branchCode = (await creditAccount.$get('branch')).Code;
        const branchCode = user.branch.Code;
        switch (type) {
            case 'FUEL':
                branchAccountNumber = 'FUEL EXPENSES';
                break;
            case 'CNG':
                branchAccountNumber = 'CNG FUEL EXPENSES';
                break;
            case 'TOLL TAX':
                branchAccountNumber = 'TOLL TAX';
                break;

            default:
                break;
        }

        const debitAccount = await this.getAccountByAccountNumber(
            branchCode + SPACE + branchAccountNumber,
            transaction,
        );
        console.log('debitAccount branch===', branchCode);
        console.log('debitAccount fuel===', debitAccount);
        // if (!debitAccount) {
        //     const scheme = await this.schemeModel.findOne({
        //         where: { name: 'indirect expenses' },
        //     });
        //     debitAccount = await this.accountModel.create(
        //         {
        //             // memberId: this.getDefaultMember(currentBranch),
        //             member_id: 1,
        //             scheme_id: scheme.id,
        //             branch_id: user.branch.id,
        //             AccountNumber: branchCode + SPACE + branchAccountNumber,
        //             DefaultAC: 1,
        //             Group: 'Indirect Expenses',
        //             PAndLGroup: 'FUEL EXPENSES',
        //             staff_id: user.id,
        //             bike_surrendered: 0,
        //             is_given_for_legal_process: 0,
        //             is_in_legal: 0,
        //             dealer_id: 0,
        //             agent_id: 0,
        //             bank_account_limit: 0,
        //             insurance_tenure: '1 Year',
        //             scheme_name: scheme.name,
        //             scheme_type: scheme.SchemeType,
        //             scheme_sub_type: scheme.type,
        //             scheme_json: scheme.toJSON(),
        //         },
        //         {
        //             transaction,
        //         },
        //     );
        // }
        if (!narration) narration = type + SPACE + ' Amount paid to ';

        narration = narration + SPACE + staffName;
        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_FUEL_CHARGES,
            ),
            user.branch_id,
            narration,
            user.workingDate.toString(false),
            user.id,
            false,
            transaction,
            creditAccount.id,
            'cash',
            vehicleNo,
        );

        await trans.addDebitAccount(debitAccount.AccountNumber, amount);
        await trans.addCreditAccount(creditAccount.AccountNumber, amount);
        console.log('narration =>', narration);
        console.log('debit Account =>', debitAccount.AccountNumber);
        await trans.execute();
    }
    public async penalty(
        amount: number,
        narration: string,
        creditAccount: Account,
        debitAccount: string,
        user: UserDTO,
        transaction?: Transaction,
        transaction_reference_type?: 'cash' | 'online' | 'cheque' | 'transfer',
        transaction_reference?: string,
        transaction_uuid?: string,
    ) /* : Promise<number> */ {
        if (!creditAccount) throw new Error('Account Not Found');
        const branchCode = (await creditAccount.$get('branch')).Code;
        // const debitAccount = await this.getAccountByAccountNumber(branchCode + SPACE + 'FUEL EXPENSES', transaction);

        // const defaultNarration =
        //     'Penal Interest Received in Account' +
        //     SPACE +
        //     creditAccount.AccountNumber;
        let debitAccountNumber = debitAccount;
        if (!debitAccount) {
            debitAccountNumber = branchCode + SPACE + CASH_ACCOUNT;
        }
        // console.log('penalty => previousData => ', narration);
        // throw new Error('penalty => ');
        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_PENALTY_AMOUNT_RECEIVED,
            ),
            user.branch_id,
            narration,
            user.workingDate.toString(false),
            user.id,
            false,
            transaction,
            user.id,
            transaction_reference_type,
            transaction_reference,
            transaction_uuid,
        );

        await trans.addDebitAccount(debitAccountNumber, amount);
        await trans.addCreditAccount(creditAccount.AccountNumber, amount);
        console.log('narration =>', narration);
        console.log('debit Account =>', debitAccount);

        return await trans.execute();
    }
    public async lockAccount(
        account_id: number,
        transaction?: Transaction,
    ): Promise<void> {
        // const account = await this.accountModel.findByPk(account_id);
        const account = await this.getAccountById(account_id, transaction);
        if (!account)
            throw new Error(
                'Loan Against Deposit Account Not Found - ' +
                    SPACE +
                    account.AccountNumber,
            );

        if (account) {
            account.LockingStatus = true;
            account.locking_type = 'SL Loan';
            account.lock_status_changed_reason =
                'Secure Loan given to Customer';
            await account.save();
        }
    }
    // public async interestPaid(
    //     account: Account,
    //     asOnDate: string,
    //     transactionType: string,
    //     transaction: Transaction,
    // ): Promise<number> {
    //     if (!asOnDate) {
    //         asOnDate = this.helperService.dateSystem().toString();
    //     }

    //     const amountCr: number = await this.accountTransactionRowModel.sum(
    //         'amountCr',
    //         {
    //             where: {
    //                 account_id: account.id,
    //                 created_at: {
    //                     [Op.lt]: asOnDate,
    //                 },
    //                 transaction_type_id:
    //                     await this.transactionService.getTransactionTypeId(
    //                         transactionType,
    //                     ),
    //             },
    //             transaction,
    //         },
    //     );
    //     return amountCr;
    // }
    public async interestPaid(
        account: Account,
        asOnDate: string,
        transactionType: string,
        transaction: Transaction,
    ): Promise<number> {
        if (!asOnDate) {
            asOnDate = this.helperService.dateSystem().toString();
        }

        console.log('asOnDate:', asOnDate);

        const transactionTypeId =
            await this.transactionService.getTransactionTypeId(transactionType);
        console.log('Transaction Type ID:', transactionTypeId);

        const amountCr: number = await this.accountTransactionRowModel.sum(
            'amountCr',
            {
                where: {
                    account_id: account.id,
                    created_at: {
                        [Op.lt]: asOnDate,
                    },
                    transaction_type_id: transactionTypeId,
                },
                transaction,
            },
        );

        console.log('Amount Cr:', amountCr);

        return amountCr || 0; // Return 0 if amountCr is null
    }

    public async reAdjustPaidValue(
        asOnDate: string,
        account: Account,
        transaction: Transaction,
    ) {
        console.log('In reAdjustPaidValue function  ==> ');
        const premiumsToAffect = await this.premiumModel.findAll({
            where: {
                account_id: account.id, // Adjust based on your model structure
                DueDate: { [Op.lte]: asOnDate },
            },
            order: [['id', 'ASC']],
            transaction,
        });

        const noOfPremiums = premiumsToAffect.length;
        console.log(
            'In reAdjustPaidValue function  noOfPremiums  ==> ',
            noOfPremiums,
        );
        let i = 1;

        for (const premium of premiumsToAffect) {
            console.log(
                'In reAdjustPaidValue function  premiumsToAffect loop===> ',
                i,
            );
            const condition = {
                account_id: premium.account_id,
                PaidOn: {
                    [Op.lt]:
                        i < noOfPremiums
                            ? this.helperService
                                  .dateSystem(premium.DueDate)
                                  .lastDateOfMonth()
                                  .addDays(1)
                                  .toString()
                            : this.helperService
                                  .dateSystem(premium.DueDate)
                                  .addDays(1)
                                  .toString(),
                },
                id: { [Op.lte]: premium.id },
            };
            const premiumCount = await this.premiumModel.count({
                where: condition,
                transaction,
            });
            console.log('premiumCount===> ', premiumCount);
            premium.Paid = premiumCount;
            await premium.save({ transaction }); // Update the premium record
            i++;
        }
    }
    public async calculateAgentCommission(
        account: Account,
        transaction: Transaction,
    ) {
        const non_commission_paid_premiums = await account.$get('premiums', {
            where: {
                AgentCommissionSend: 0,
                // Paid: {
                //     [Op.ne]: 0,
                // },
                PaidOn: {
                    [Op.ne]: null,
                },
            },
            transaction,
        });
        let commission = 0;
        for (const premium of non_commission_paid_premiums) {
            commission +=
                premium.Amount * (premium.AgentCommissionPercentage / 100);
            console.log('(premium.Amount  === ', premium.Amount);
            console.log(
                '(premium.AgentCommissionPercentage  === ',
                premium.AgentCommissionPercentage,
            );
            console.log('in loop commission  === ', commission);
            premium.AgentCommissionSend = true;
            await premium.save({ transaction });
            console.log('In adjust premium hooks', commission);
        }
        console.log('calculateAgentCommission function==>', commission);
        return commission;
    }

    public async calculateAgentCollection(
        account: Account,
        transaction: Transaction,
    ) {
        const allPaidNonCollectedPremiums = await account.$get('premiums', {
            where: {
                account_id: account.id,
                AgentCollectionChargesSend: 0,
                // Paid: {
                //     [Op.ne]: 0, // Assuming you want to exclude where Paid is not 0
                // },
                PaidOn: {
                    [Op.ne]: null,
                },
            },
            transaction,
        });
        let commission = 0;
        console.log(
            'allPaidNonCollectedPremiums==> ',
            allPaidNonCollectedPremiums,
        );
        for (const premium of allPaidNonCollectedPremiums) {
            commission +=
                (premium.Amount * premium.AgentCollectionChargesPercentage) /
                100.0;

            premium.AgentCollectionChargesSend = true;
            await premium.save({ transaction });
            console.log('collection in loop => ', commission);
        }
        const collectionForThisAgent = Math.round(commission * 100) / 100;
        console.log('collectionForThisAgent => ', collectionForThisAgent);

        console.log('commission => ....', commission);
        return collectionForThisAgent;
    }

    async debitWithTransaction(
        account: DebitOrCreditInfo,
        transactionId: number,
        onlyTransaction: boolean = false,
        transactionTypeId: number,
        staff_id: number,
        branch_id: number,
        reference_id: number,
        voucher_no: string,
        narration: string,
        transactionDate: string,
        transaction_reference_type: string,
        transaction_reference: string,
        sequelizeTransaction: Transaction,
        uuid: string,
    ): Promise<void> {
        // Create a new transaction row for debit
        await this.transactionRowModel.create(
            {
                amountDr: account.amount,
                side: 'DR',
                transaction_id: transactionId,
                account_id: account.accountId,
                transaction_type_id: transactionTypeId,
                staff_id: staff_id,
                branch_id: branch_id,
                scheme_id: account.scheme_id,
                balance_sheet_id: account.balance_sheet_id,
                reference_account_id: reference_id,
                voucher_no: voucher_no,
                scheme_name: account.scheme_name,
                scheme_type: account.scheme_type,
                scheme_sub_type: account.scheme_sub_type,
                Narration: narration,
                transaction_reference_type: transaction_reference_type,
                transaction_reference: transaction_reference,
                created_at: transactionDate,
                uuid: uuid,
            },
            {
                transaction: sequelizeTransaction,
            },
        );

        // Additional properties like scheme_id and balance_sheet_id should be set based on your schema
        // transactionRow.schemeId = ...
        // transactionRow.balanceSheetId = ...

        if (!onlyTransaction) {
            await this.debitOnly(
                account.accountId,
                account.amount,
                sequelizeTransaction,
            );
        } else {
            throw new Error('ONly transaction DebitOnly');
        }
    }

    async creditWithTransaction(
        account: DebitOrCreditInfo,
        transactionId: number,
        onlyTransaction: boolean = false,
        transactionTypeId: number,
        staff_id: number,
        branch_id: number,
        reference_id: number,
        voucher_no: string,
        narration: string,
        transactionDate: string,
        transaction_reference_type: string,
        transaction_reference: string,
        sequelizeTransaction: Transaction,
        uuid: string,
    ): Promise<void> {
        // Create a new transaction row for credit
        await this.transactionRowModel.create(
            {
                amountCr: account.amount,
                side: 'CR',
                transaction_id: transactionId,
                account_id: account.accountId,
                transaction_type_id: transactionTypeId,
                staff_id: staff_id,
                branch_id: branch_id,
                scheme_id: account.scheme_id,
                balance_sheet_id: account.balance_sheet_id,
                reference_account_id: reference_id,
                voucher_no: voucher_no,
                scheme_name: account.scheme_name,
                scheme_type: account.scheme_type,
                scheme_sub_type: account.scheme_sub_type,
                Narration: narration,
                transaction_reference_type: transaction_reference_type,
                transaction_reference: transaction_reference,
                created_at: transactionDate,
                uuid: uuid,
            },
            {
                transaction: sequelizeTransaction,
            },
        );

        if (!onlyTransaction) {
            await this.creditOnly(
                account.accountId,
                account.amount,
                sequelizeTransaction,
            );
        } else {
            throw new Error('ONly transaction CreditOnly');
        }
    }

    private async debitOnly(
        accountId: number,
        amount: number,
        sequelizeTransaction?: Transaction,
    ): Promise<void> {
        // Fetch the account for additional logic, if necessary
        // const account = await this.accountModel.findByPk(accountId);

        // Perform an atomic increment operation on the CurrentBalanceDr field
        await this.accountModel.increment('currentBalanceDr', {
            by: amount,
            where: { id: accountId },
            transaction: sequelizeTransaction,
        });

        // Trigger any hooks or additional logic, make sure to handle hooks after the increment to ensure data consistency
        // this.hooksService.trigger('beforeAccountDebited', account, amount);
        // ... other logic like closing the account if paid completely
    }

    private async creditOnly(
        accountId: number,
        amount: number,
        sequelizeTransaction?: Transaction,
    ): Promise<void> {
        // Fetch the account for additional logic, if necessary
        // const account = await this.accountModel.findByPk(accountId);

        // Perform an atomic increment operation on the CurrentBalanceCr field
        await this.accountModel.increment('currentBalanceCr', {
            by: amount,
            where: { id: accountId },
            transaction: sequelizeTransaction,
        });

        // Trigger any hooks or additional logic, make sure to handle hooks after the increment to ensure data consistency
        // this.hooksService.trigger('beforeAccountCredited', account, amount);
        // ... other logic like closing the account if paid completely
    }

    public async preMatureInfo(
        account: Account,
        user: UserDTO,
        transaction: Transaction,
        onDate: Date | null = null,
        isMaturity = false,
    ): Promise<any> {
        if (!onDate) onDate = new Date();

        // Parse the pre-mature interests string (e.g. "3:3.5,6:4")
        // Option 1: Type assertion (if you're sure it's a string)
        const percentagesString = account.scheme_json
            .pre_mature_interests as string;
        const percentages = percentagesString
            .split(',')
            .map((pair) => pair.split(':').map(parseFloat));

        // Calculate months since account creation
        const created_myDate = new MyDate(account.created_at.toString());
        const monthsTotal = user.workingDate.monthsDifference(
            created_myDate.getDate(),
        );

        console.log('percentages ', percentages);
        console.log('created_myDate ', created_myDate);
        console.log('monthsTotal', monthsTotal);

        // Get paid premiums
        const paidPremiumCount = await this.getPaidPremiumsCount(
            account,
            null,
            transaction,
        );

        // Default values
        const info = {
            monthsTotal: monthsTotal,
            daysMonthsTotal: monthsTotal,
            premiumsPaid: paidPremiumCount,
            applicablePercentage: account.scheme_json.interest, // Default interest rate
            canPremature: false,
        };

        if (isMaturity) {
            return info;
        }

        // Find applicable interest rate based on months and premiums paid
        for (const [months, interestRate] of percentages) {
            console.log('interestRate', interestRate);
            console.log('months', months);
            if (monthsTotal >= months) {
                info.canPremature = true;

                if (paidPremiumCount >= monthsTotal) {
                    console.log('paidPremiumCount', paidPremiumCount);
                    console.log('interestRate', interestRate);
                    info.applicablePercentage = interestRate;
                } else {
                    info.applicablePercentage = interestRate;
                    // Default to the lowest pre-mature interest rate if premiums aren't fully paid
                    // console.log('else', percentages[0][1]);
                    // info.applicablePercentage = percentages[0][1];
                }
            }
            console.log('info.applicablePercentage', info.applicablePercentage);
        }

        // console.log(
        //     'PreMatureAccount Info ============================== ',
        //     info,
        // );
        return info;
    }
    public async preMature(
        onDate: Date | null = null,
        returnAmount: boolean = false,
        preMatureAccount: Account,
        otherData: any,
        isMaturity: boolean = false,
        transactionType: string,
        percentages: any,
        transaction: Transaction,
    ): Promise<void | number> {
        if (!onDate) onDate = new Date();
        // const info = await this.preMatureInfo(onDate, isMaturity, transaction);
        const info = await this.preMatureInfo(
            preMatureAccount,
            otherData.user,
            transaction,
        );
        console.log('info', info);

        if (!isMaturity && !info.canPremature)
            throw new Error('You cannot pre mature this account');

        // const givenInterest = await this.interestPaid(onDate, transaction);
        const givenInterest = await this.interestPaid(
            preMatureAccount,
            otherData.user.workingDate.toString(),
            transactionType,
            transaction,
        );
        const newApplicablePercentage =
            percentages || info.applicablePercentage;

        const monthsToCheck = info.daysMonthsTotal;
        const yearsCompleted = Math.floor(monthsToCheck / 12);
        const uncompletedMonths = monthsToCheck - 12 * yearsCompleted;

        let product = 0;
        let interest = 0;

        const loop = yearsCompleted + (uncompletedMonths > 0 ? 1 : 0);
        const premiumMode =
            preMatureAccount.scheme_json.PremiumMode === 'Y' ? 1 : 12;
        console.log('yearsCompleted', yearsCompleted);
        console.log('monthsToCheck', monthsToCheck);
        console.log('uncompletedMonths', uncompletedMonths);
        console.log('loop', loop);
        for (let i = 1; i <= loop; i++) {
            const premiumsToSum = await this.premiumModel.findAll({
                where: {
                    account_id: preMatureAccount.id,
                    Paid: { [Op.gte]: 1 },
                },
                order: [['id', 'ASC']],
                offset: premiumMode * (i - 1),
                limit: premiumMode,
                transaction,
            });

            // Calculate sum of (Paid * Amount) + interest for this batch
            const batchSum = premiumsToSum.reduce(
                (sum, premium) =>
                    sum +
                    Number(premium.Paid) * Number(premium.Amount) +
                    interest,
                0,
            );
            // console.log('premiumsToSum', premiumsToSum);
            console.log('batch sum', batchSum);

            console.log('product', product);
            product += batchSum;

            console.log('newApplicablePercentage', newApplicablePercentage);
            interest =
                (product * newApplicablePercentage) / (premiumMode * 100);
            console.log('interest', interest);
        }
        const paidPremium = await this.getPaidPremiumsCount(
            preMatureAccount,
            otherData.user.workingDate.toString(),
            transaction,
        );
        console.log('paidPremium', paidPremium);
        const amountToGive = Math.round(
            paidPremium * preMatureAccount.Amount + interest,
        );

        if (returnAmount) {
            return amountToGive;
        }

        const transactions = await this.transactionRowModel.findAll({
            where: {
                account_id: preMatureAccount.id,
            },
            transaction,
        });

        const crSum = transactions.reduce(
            (sum, row) => sum + Number(row.amountCr),
            0,
        );
        const difference = amountToGive - crSum;
        info.prematureAmount = difference;
        console.log('givenInterest', givenInterest);
        console.log('amountToGiven', amountToGive);
        console.log('cr Sum', crSum);
        console.log('difference', difference);
        console.log('info', info);
        return info;
        // Create transaction handler
        // const transactionHandler = this.transactionService;

        // if (difference > 0) {
        //     // Amount to give is more, need to give more payment
        //     await transactionHandler.createNewTransaction(
        //         'TRA_INTEREST_POSTING_IN_RECURRING',
        //         this.account.branch_id,
        //         onDate,
        //         `Pre mature remaining interest posting till date in ${this.account.AccountNumber}`,
        //         null,
        //         { reference_id: this.account.id },
        //         transaction,
        //     );

        //     const debitAccount = `${this.account.branch_code} ${this.SP} INTEREST_PAID_ON ${this.SP} ${this.account.scheme_name}`;
        //     await transactionHandler.addDebitAccount(
        //         debitAccount,
        //         difference,
        //         transaction,
        //     );
        //     await transactionHandler.addCreditAccount(
        //         this.account.AccountNumber,
        //         difference,
        //         transaction,
        //     );
        //     await transactionHandler.execute(transaction);
        // } else if (difference < 0) {
        //     // Amount already given is more, need to revert excess
        //     const absDifference = Math.abs(difference);
        //     await transactionHandler.createNewTransaction(
        //         'TRA_EXCESS_AMOUNT_REVERT',
        //         this.account.branch_id,
        //         onDate,
        //         `Excess amount reverted in ${this.account.AccountNumber}`,
        //         null,
        //         { reference_id: this.account.id },
        //         transaction,
        //     );

        //     await transactionHandler.addDebitAccount(
        //         this.account.AccountNumber,
        //         absDifference,
        //         transaction,
        //     );
        //     const creditAccount = `${this.account.branch_code} ${this.SP} INTEREST_PAID_ON ${this.SP} ${this.account.scheme_name}`;
        //     await transactionHandler.addCreditAccount(
        //         creditAccount,
        //         absDifference,
        //         transaction,
        //     );
        //     await transactionHandler.execute(transaction);
        // }

        // if (accountToCredit) {
        //     // Only for premature, not in maturity case
        //     await transactionHandler.createNewTransaction(
        //         this.transaction_withdraw_type,
        //         this.account.branch_id,
        //         onDate,
        //         `RD Pre Mature Payment Given in ${this.account.AccountNumber}`,
        //         null,
        //         { reference_id: this.account.id },
        //         transaction,
        //     );

        //     let finalCreditAmount = amountToGive;

        //     await transactionHandler.addDebitAccount(
        //         this.account.AccountNumber,
        //         amountToGive,
        //         transaction,
        //     );

        //     if (Object.keys(otherCharges).length > 0) {
        //         await transactionHandler.addCreditAccount(
        //             otherCharges.Account,
        //             otherCharges.Amount,
        //             transaction,
        //         );
        //         finalCreditAmount -= otherCharges.Amount;
        //     }

        //     if (Object.keys(otherBonus).length > 0) {
        //         await transactionHandler.addDebitAccount(
        //             otherBonus.Account,
        //             otherBonus.Amount,
        //             transaction,
        //         );
        //         finalCreditAmount += otherBonus.Amount;
        //     }

        //     await transactionHandler.addCreditAccount(
        //         accountToCredit,
        //         finalCreditAmount,
        //         transaction,
        //     );
        //     await transactionHandler.execute(transaction);
    }

    // Mark mature and deactivate
    // await this.account.update(
    //     {
    //         MaturedStatus: true,
    //         ActiveStatus: false,
    //     },
    //     { transaction },
    // );
    // }
    public async getPremiumsCount(
        accountId: number,
        transaction: Transaction,
    ): Promise<number> {
        return await this.premiumModel.count({
            where: { account_id: accountId },
            transaction,
        });
    }
    public async getDuePremiumsCount(account: Account, asOnDate: string) {
        return await this.premiumModel.count({
            where: {
                account_id: account.id,
                PaidOn: null,
                // DueDate: {
                //     [Op.lt]: this.helperService
                //         .dateSystem(asOnDate)
                //         .addDays(1)
                //         .toString(),
                // },
            },
        });
    }
    public async getOverDuePremiumsCount(account: Account, asOnDate: string) {
        return await this.premiumModel.count({
            where: {
                account_id: account.id,
                PaidOn: null,
                DueDate: {
                    [Op.lt]: this.helperService
                        .dateSystem(asOnDate)
                        .addDays(1)
                        .toString(),
                },
            },
        });
    }
    public async getDuePremiumsAmount(
        account: Account,
        asOnDate?: string,
    ): Promise<number> {
        const whereClause: any = {
            account_id: account.id,
            PaidOn: null,
        };

        if (asOnDate) {
            whereClause.DueDate = {
                [Op.lt]: this.helperService
                    .dateSystem(asOnDate)
                    .addDays(1)
                    .toString(),
            };
        }

        console.log('whereClause:', whereClause); // Debugging output

        const duePremiumsSum = await this.premiumModel.sum('Amount', {
            where: whereClause,
        });

        console.log('duePremiumsSum:', duePremiumsSum); // Debugging output

        return duePremiumsSum || 0; // Return 0 if duePremiumsSum is undefined or null
    }
    public async getDueDateDay(
        accountId: number,
        transaction: Transaction,
    ): Promise<number | null> {
        const premium = await this.premiumModel.findOne({
            where: { account_id: accountId },
            // order: [['DueDate', 'ASC']],
            transaction,
        });

        if (premium && premium.DueDate) {
            const dueDate = new Date(premium.DueDate);
            return dueDate.getDate(); // Returns the day of the month (1-31)
        }

        return null; // If no premium or DueDate is found, return null
    }
    public async getLastPremiumDate(
        accountId: number,
        transaction: Transaction,
    ): Promise<Date | null> {
        const premium = await this.premiumModel.findOne({
            where: { account_id: accountId },
            order: [['id', 'DESC']],
            transaction,
        });

        return premium ? premium.DueDate : null;
    }
    public async getPremiumAmount(
        accountId: number,
        transaction: Transaction,
    ): Promise<number | null> {
        const premium = await this.premiumModel.findOne({
            where: { account_id: accountId },
            order: [['id', 'DESC']],
            transaction,
        });

        return premium ? premium.Amount : null;
    }
    public async getDuePenality(
        accountId: number,
        transactionType: string,
        transaction: Transaction,
        asOnDate?: string,
    ): Promise<number> {
        const transactionTypeId =
            await this.transactionService.getTransactionTypeId(transactionType);
        console.log('Transaction Type ID:', transactionTypeId);
        const whereClause: any = {
            account_id: accountId,
            transaction_type_id: transactionTypeId,
        };

        // if (!asOnDate) {
        //     asOnDate = this.helperService.dateSystem().toString();
        // }
        if (asOnDate) {
            whereClause.created_at = {
                [Op.lt]: this.helperService
                    .dateSystem(asOnDate)
                    .addDays(1)
                    .toString(),
            };
        }
        console.log('asOnDate:', asOnDate);

        const amountDr: number = await this.accountTransactionRowModel.sum(
            'amountDr',
            {
                where: whereClause,
                transaction,
            },
        );

        console.log('getDuePenality Amount Dr:', amountDr);

        return amountDr || 0; // Return 0 if amountCr is null
    }
    public async getOtherCharges(
        accountId: number,
        transaction: Transaction,
        asOnDate?: string,
    ): Promise<number> {
        // const transactionTypeId =
        //     await this.transactionService.getTransactionTypeId(transactionType);
        // console.log('Transaction Type ID:', transactionTypeId);65,70,68,77,86,80,83,84,71,66,75,78,69,82,81,87,8,28,31
        const whereClause: any = {
            account_id: accountId,
            // transaction_type_id: { [Op.in]: [13, 39, 46] },
            transaction_type_id: {
                [Op.notIn]: [
                    65, 70, 68, 77, 86, 80, 83, 84, 71, 66, 75, 78, 69, 82, 81,
                    87, 8, 28, 31,
                ],
            },
        };

        // if (!asOnDate) {
        //     asOnDate = this.helperService.dateSystem().toString();
        // }
        if (asOnDate) {
            whereClause.created_at = {
                [Op.lt]: this.helperService
                    .dateSystem(asOnDate)
                    .addDays(1)
                    .toString(),
            };
        }
        console.log('asOnDate:', asOnDate);

        const amountDr: number = await this.accountTransactionRowModel.sum(
            'amountDr',
            {
                where: whereClause,
                transaction,
            },
        );

        console.log('Amount Dr:', amountDr);

        return amountDr || 0; // Return 0 if amountCr is null
    }
    public async getOtherReceived(
        account: Account,
        transaction: Transaction,
        asOnDate?: string,
    ): Promise<number> {
        // const transactionTypeId =
        //     await this.transactionService.getTransactionTypeId(transactionType);
        // console.log('Transaction Type ID:', transactionTypeId);
        const whereClause: any = {
            account_id: account.id,
            transaction_type_id: {
                [Op.notIn]: [
                    65, 70, 68, 77, 86, 80, 83, 84, 71, 66, 75, 78, 69, 82, 81,
                    87, 52,
                ],
            },
        };

        // if (!asOnDate) {
        //     asOnDate = this.helperService.dateSystem().toString();
        // }
        if (asOnDate) {
            whereClause.created_at = {
                [Op.lt]: this.helperService
                    .dateSystem(asOnDate)
                    .addDays(1)
                    .toString(),
            };
        }
        console.log('asOnDate:', asOnDate);

        const amountCr: number = await this.accountTransactionRowModel.sum(
            'amountCr',
            {
                where: whereClause,
                transaction,
            },
        );

        const paidPremiumCount = await this.getPaidPremiumsCount(
            account,
            null,
            transaction,
        );
        const premiumAmount = await this.getPremiumAmount(
            account.id,
            transaction,
        );
        console.log('Amount OtherReceived Cr:', amountCr);
        console.log('paidPremiumCount :', paidPremiumCount);
        console.log('premiumAmount :', premiumAmount);

        const paidPremium = paidPremiumCount * premiumAmount;
        const otherReceived = amountCr - paidPremium;
        // return amountCr || paidPremium || 0; // Return paidPremium if amountCr is null or 0
        return Math.abs(otherReceived) || 0; // Return paidPremium if amountCr is null or 0
    }
    public async getFDAmountForInterest(
        account: Account,
        transaction: Transaction,
    ): Promise<number> {
        const maturityDate = new MyDate(new Date(account.maturity_date));
        const createdAt = new MyDate(new Date(account.created_at));

        let amount = account.Amount;
        console.log('fist amount', amount);
        const days = maturityDate.daysDifference(createdAt.getDate());
        const years_completed = Math.floor(days / 365);

        const remaining_days = days % 365;

        // Type assertion and conversion from string to number
        const interestRateString = account.scheme_json.Interest as string;
        const interestRate = parseFloat(interestRateString);
        for (let i = 0; i < years_completed; i++) {
            const interest = (amount * interestRate) / 100;
            amount += interest;
        }
        console.log('after Year  amount', amount);
        if (remaining_days) {
            const interest = ((amount * interestRate) / 36500) * remaining_days;
            amount += interest;
        }
        console.log('after Remaining  amount', amount);
        console.log('Maturity dates', maturityDate);
        console.log('created dates', createdAt);
        console.log('year Complete', years_completed);
        console.log('remaining_days', remaining_days);
        console.log('created dates', createdAt);
        console.log('Interest', typeof interestRate);
        console.log('calculate days', days);
        return amount || 0; // Return paidPremium if amountCr is null or 0
    }
    public numberToWords(num: number): string {
        const belowTwenty = [
            '',
            'ONE',
            'TWO',
            'THREE',
            'FOUR',
            'FIVE',
            'SIX',
            'SEVEN',
            'EIGHT',
            'NINE',
            'TEN',
            'ELEVEN',
            'TWELVE',
            'THIRTEEN',
            'FOURTEEN',
            'FIFTEEN',
            'SIXTEEN',
            'SEVENTEEN',
            'EIGHTEEN',
            'NINETEEN',
        ];
        const tens = [
            '',
            '',
            'TWENTY',
            'THIRTY',
            'FORTY',
            'FIFTY',
            'SIXTY',
            'SEVENTY',
            'EIGHTY',
            'NINETY',
        ];

        const units = ['', ' THOUSAND', ' LAKH', ' CRORE'];

        const convertBelowThousand = (n: number): string => {
            if (n === 0) return '';
            if (n < 20) return belowTwenty[n];
            if (n < 100)
                return (
                    tens[Math.floor(n / 10)] +
                    (n % 10 !== 0 ? '-' + belowTwenty[n % 10] : '')
                );
            return (
                belowTwenty[Math.floor(n / 100)] +
                ' HUNDRED' +
                (n % 100 !== 0 ? ' AND ' + convertBelowThousand(n % 100) : '')
            );
        };

        if (num === 0) return 'zero';

        let result = '';
        let unitIndex = 0;

        // Process thousands separately to handle the Indian numbering system
        while (num > 0) {
            let remainder = num % 1000;
            if (unitIndex === 1) {
                // thousands
                remainder = num % 100;
                num = Math.floor(num / 100);
            } else {
                num = Math.floor(num / 1000);
            }

            if (remainder !== 0) {
                result =
                    convertBelowThousand(remainder) +
                    units[unitIndex] +
                    (result ? ' ' + result : '');
            }
            unitIndex++;
        }

        return result.trim() + ' RUPEES ONLY';
    }

    public async editAccountNumber(
        account_id: number,
        newAccountNumber: string,
        transaction?: Transaction,
    ): Promise<void> {
        const account = await this.getAccountById(account_id, transaction);

        if (!account) {
            throw new Error('Account not found');
        }

        const updateTransaction = await this.accountTraModel.findOne({
            where: {
                reference_id: account_id,
            },
            order: [['id', 'ASC']],
            transaction,
        });
        // if (!updateTransaction) {
        //     throw new Error('Transaction not found');
        // }
        if (updateTransaction) {
            const oldAccountNumber = account.AccountNumber;

            // Extract the prefix from the old account number (all letters until the first digit)
            const prefix = oldAccountNumber.match(/^[a-zA-Z]+/);
            if (!prefix) {
                throw new Error('Invalid account number format');
            }
            console.log('prefix:', prefix);

            // Find the part in the narration that matches the prefix + number and replace it with the new account number
            const updatedNarration = updateTransaction.narration.replace(
                new RegExp(`${prefix[0]}\\d+`, 'g'), // Find the full old account number (prefix + number)
                newAccountNumber, // Replace it with the new account number
            );
            console.log('New Narration:', updatedNarration);
            // Update the transaction with the modified narration
            await updateTransaction.update(
                {
                    narration: updatedNarration,
                },
                { transaction },
            );
            console.log('updated', updateTransaction);

            const trRow = await this.accountTransactionRowModel.findAll({
                where: { transaction_id: updateTransaction.id },
                transaction,
            });
            for (const tr of trRow) {
                await tr.update(
                    {
                        Narration: updatedNarration,
                    },
                    { transaction },
                );
                console.log('updated', tr);
            }

            // throw new Error('New Narration');
        }
    }
}
