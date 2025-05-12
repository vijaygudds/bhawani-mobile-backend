import { Transaction } from 'sequelize';
import { HelperService } from 'src/helper/helper.service';
import Account from 'src/models/Account';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import Branch from 'src/models/Branch';
import Scheme from 'src/models/Scheme';
import TransactionType from 'src/models/TransactionType';
import { VoucherService } from 'src/voucher/voucher.service';
import { BRANCH_AND_DIVISIONS } from '../dto/constants';
import { ValidationException } from '../qnatk/src/Exceptions/ValidationException';
import { HooksService } from '../qnatk/src';
import { DebitCreditWithTransactionDto } from '../hooks/AccountHooks/Account/debitcredit-dto';
import { MyDate } from 'src/helper/my-date';

export class DebitOrCreditInfo {
    accountId: number;
    AccountNumber: string;
    amount: number;
    branch_id: number;
    branchCode: string;
    scheme_id: number;
    balance_sheet_id: number;
    scheme_name: string;
    scheme_type: string;
    scheme_sub_type: string;
}

interface TransactionDetails {
    transactionTypeId: number;
    branchId: number;
    narration: string;
    transactionDate: string;
    staff_id: number;
    onlyTransaction: boolean;
    reference_id: number;
    transaction_reference_type: string;
    transaction_reference: string;
}

//

export class TransactionContext {
    private drAccounts: DebitOrCreditInfo[] = [];
    private crAccounts: DebitOrCreditInfo[] = [];
    private createCalled: boolean = false;
    private allDebitAccountsAreMine: boolean = true;
    private allCreditAccountsAreMine: boolean = true;
    private otherBranchesInvolved: Set<number> = new Set();
    private executed: boolean = false;

    private transactionTypeId: number;
    private narration: string;
    private transactionDate: string;
    private onlyTransaction: boolean = false;
    private currentBranchId: number;

    private staff_id: number;
    private voucher_no: number;
    private reference_id?: number;

    private transaction_reference_type: string;
    private transaction_reference: string;

    public uuid: string;
    private invoiceNumber: number | null = null;
    private is_sales_invoice: boolean = false;

    constructor(
        private readonly transactionModel: typeof AccountTransaction,
        private readonly transactionRowModel: typeof AccountTransactionRow,
        private readonly accountModel: typeof Account,
        private readonly voucherService: VoucherService,
        private readonly transactionTypeModel: typeof TransactionType,
        private readonly helperService: HelperService,
        private readonly hooksService: HooksService,
        private readonly sequelizeTransaction: Transaction,
        transactionDetails: TransactionDetails,
        uuid?: string,
    ) {
        this.transactionTypeId = transactionDetails.transactionTypeId;
        this.narration = transactionDetails.narration;
        this.transactionDate = transactionDetails.transactionDate;
        this.currentBranchId = transactionDetails.branchId;
        this.onlyTransaction = transactionDetails.onlyTransaction;
        this.createCalled = true;
        this.staff_id = transactionDetails.staff_id;

        this.reference_id = transactionDetails.reference_id;
        this.transaction_reference_type =
            transactionDetails.transaction_reference_type;
        this.transaction_reference = transactionDetails.transaction_reference;

        this.uuid = uuid ? uuid : this.helperService.generateUUID();
    }

    async getAccountStructure(
        AccountNumber: string,
        amount: number,
    ): Promise<any> {
        const account = await this.accountModel.findOne({
            include: [
                { model: Branch, as: 'branch', attributes: ['Code'] },
                {
                    model: Scheme,
                    as: 'scheme',
                    attributes: ['balance_sheet_id'],
                },
            ],
            where: { AccountNumber },
            transaction: this.sequelizeTransaction,
        });
        if (!account)
            throw new Error(
                `Account with account number ${AccountNumber} not found.`,
            );

        return {
            accountId: account.id,
            amount,
            branch_id: account.branch_id,
            branchCode: account.branch.Code,
            AccountNumber: account.AccountNumber,
            scheme_id: account.scheme_id,
            balance_sheet_id: account.scheme.balance_sheet_id,
            scheme_name: account.scheme_name,
            scheme_type: account.scheme_type,
            scheme_sub_type: account.scheme_sub_type,
        };
    }

    async addDebitAccount(
        AccountNumber: string,
        amount: number,
    ): Promise<void> {
        const account = await this.getAccountStructure(AccountNumber, amount);
        this.drAccounts.push(account);

        if (account.branch_id !== this.currentBranchId) {
            this.allDebitAccountsAreMine = false;
            this.otherBranchesInvolved.add(account.branch_id);
        }
    }

    async addCreditAccount(
        AccountNumber: string,
        amount: number,
    ): Promise<void> {
        const account = await this.getAccountStructure(AccountNumber, amount);
        this.crAccounts.push(account);

        if (account.branch_id !== this.currentBranchId) {
            this.allCreditAccountsAreMine = false;
            this.otherBranchesInvolved.add(account.branch_id);
        }
    }

    pushToDrAccounts(account: DebitOrCreditInfo, amount: number): void {
        // check if account is already in the list then add the amount to the existing account
        const index = this.drAccounts.findIndex(
            (acc) => acc.AccountNumber === account.AccountNumber,
        );
        if (index !== -1) {
            this.drAccounts[index].amount += amount;
            return;
        }
        this.drAccounts.push({ ...account, amount });
    }

    pushToCrAccounts(account: DebitOrCreditInfo, amount: number): void {
        // check if account is already in the list then add the amount to the existing account
        const index = this.crAccounts.findIndex(
            (acc) => acc.AccountNumber === account.AccountNumber,
        );
        if (index !== -1) {
            this.crAccounts[index].amount += amount;
            return;
        }
        this.crAccounts.push({ ...account, amount });
    }

    getDrSize(): number {
        return this.drAccounts.length;
    }

    getCrSize(): number {
        return this.crAccounts.length;
    }

    getDrSum(): number {
        return this.drAccounts.reduce((sum, { amount }) => sum + amount, 0);
    }

    getCrSum(): number {
        return this.crAccounts.reduce((sum, { amount }) => sum + amount, 0);
    }

    async sanitizeTransaction(): Promise<void> {
        const drTotal = this.drAccounts.reduce(
            (sum, { amount }) => sum + amount,
            0,
        );
        const crTotal = this.crAccounts.reduce(
            (sum, { amount }) => sum + amount,
            0,
        );

        console.log('this.drAccounts', this.drAccounts);
        console.log('this.crAccounts', this.crAccounts);
        const delta = drTotal - crTotal;
        if (Math.abs(delta) < 1) {
            if (delta > 0) {
                this.drAccounts[this.drAccounts.length - 1].amount -= delta;
            } else {
                this.crAccounts[this.crAccounts.length - 1].amount += delta;
            }
        }
    }

    async execute(): Promise<number> {
        console.log('executing transaction');
        this.voucher_no = await this.voucherService.getNextVoucherNumber(
            this.currentBranchId,
            this.transactionDate,
            this.sequelizeTransaction,
        );
        if (!this.createCalled)
            throw new Error(
                'Create transaction function must be called first.',
            );
        await this.sanitizeTransaction();

        // Validate the transaction
        if (!this.isValidTransaction()) {
            throw new Error('Transaction is not valid');
        }

        // throw new Error('after validate');

        // Special condition check
        const allAccountsBranchId = this.drAccounts[0]?.branch_id;
        const allAccountsSameBranch =
            this.drAccounts.every(
                (acc) => acc.branch_id === allAccountsBranchId,
            ) &&
            this.crAccounts.every(
                (acc) => acc.branch_id === allAccountsBranchId,
            );

        // Update currentBranchId if all accounts are from the same branch
        if (allAccountsSameBranch) {
            this.currentBranchId = allAccountsBranchId;
        } else {
            // Check for at most 2 different branches
            const accountBranches = new Set(
                this.drAccounts
                    .map((acc) => acc.branch_id)
                    .concat(this.crAccounts.map((acc) => acc.branch_id)),
            );
            if (accountBranches.size === 2) {
                const branchArray = [...accountBranches];
                if (!branchArray.includes(this.currentBranchId)) {
                    // If currentBranchId is not one of the branches in the accounts, update it to one of them
                    this.currentBranchId = branchArray[0];
                }
            }
        }

        // Execute the transaction based on the type
        if (
            (this.allDebitAccountsAreMine && this.allCreditAccountsAreMine) ||
            allAccountsSameBranch
        ) {
            console.log('executing single branch transaction');
            this.executed = true;
            return await this.executeSingleBranch();
        } else {
            if (this.otherBranchesInvolved.size > 2) {
                throw new ValidationException({
                    error: [
                        'Transaction involving more than 2 branches is not allowed',
                    ],
                });
            }

            console.log('executing inter branch transaction');
            this.executed = true;
            return await this.executeInterBranch();
        }
    }

    private async executeSingleBranch(): Promise<number> {
        if (this.drAccounts.length === 0 || this.crAccounts.length === 0) {
            return;
        }

        const totalDebitAmountSum = this.drAccounts.reduce(
            (sum, { amount }) => sum + amount,
            0,
        );
        const totalCreditAmountSum = this.crAccounts.reduce(
            (sum, { amount }) => sum + amount,
            0,
        );

        if (totalDebitAmountSum == 0 && totalCreditAmountSum == 0) return;

        const { id: transactionId } = await this.transactionModel.create(
            {
                transaction_type_id: this.transactionTypeId,
                narration: this.narration,
                created_at: new MyDate(this.transactionDate).getDate(),
                branch_id: this.currentBranchId,
                staff_id: this.staff_id,
                reference_id: this.reference_id,
                voucher_no: this.voucher_no,
                transaction_reference_type: this.transaction_reference_type,
                transaction_reference: this.transaction_reference,
                uuid: this.uuid,
                invoice_no: this.invoiceNumber,
                SaleInvoiceNo: this.is_sales_invoice
                    ? this.invoiceNumber
                    : null,
                is_sale_invoice: this.is_sales_invoice,
            },
            {
                transaction: this.sequelizeTransaction,
            },
        );

        let totalDebitAmount = 0;
        for (const account of this.drAccounts) {
            if (account.amount === 0) continue;
            // Replace this with the actual method to debit an account

            const hookData: DebitCreditWithTransactionDto = {
                account: account,
                branch_id: this.currentBranchId,
                narration: this.narration,
                onlyTransaction: false,
                reference_id: this.reference_id,
                staff_id: this.staff_id,
                transactionId: transactionId,
                transactionTypeId: this.transactionTypeId,
                voucher_no: this.voucher_no,
                transactionDate: this.transactionDate,
                transaction_reference_type: this.transaction_reference_type,
                transaction_reference: this.transaction_reference,
                uuid: this.uuid,
            };
            await this.hooksService.triggerHooks(
                'execute:debit:Account',
                { data: hookData },
                this.sequelizeTransaction,
            );
            totalDebitAmount += account.amount;
        }

        let totalCreditAmount = 0;
        for (const account of this.crAccounts) {
            if (account.amount === 0) continue;
            // Replace this with the actual method to credit an account
            const hookData: DebitCreditWithTransactionDto = {
                account: account,
                branch_id: this.currentBranchId,
                narration: this.narration,
                onlyTransaction: false,
                reference_id: this.reference_id,
                staff_id: this.staff_id,
                transactionId: transactionId,
                transactionTypeId: this.transactionTypeId,
                voucher_no: this.voucher_no,
                transactionDate: this.transactionDate,
                transaction_reference_type: this.transaction_reference_type,
                transaction_reference: this.transaction_reference,
                uuid: this.uuid,
            };
            await this.hooksService.triggerHooks(
                'execute:credit:Account',
                { data: hookData },
                this.sequelizeTransaction,
            );
            totalCreditAmount += account.amount;
        }
        // console.log('totalDebitAmount', totalDebitAmount);
        // console.log('totalCreditAmount', totalCreditAmount);
        // if (totalDebitAmount !== totalCreditAmount) {
        //     throw new Error('Debit and Credit must be the same');
        // }
        // Convert to cents (integers) and compare
        const debitCents = Math.round(totalDebitAmount * 100);
        const creditCents = Math.round(totalCreditAmount * 100);

        if (debitCents !== creditCents) {
            throw new Error('Debit and Credit must be the same');
        }

        return transactionId;
    }

    async executeInterBranch(): Promise<number> {
        if (this.drAccounts.length === 0 || this.crAccounts.length === 0) {
            return;
        }

        // Identifying the other branch involved
        const otherBranchId = [...this.otherBranchesInvolved].find(
            (id) => id !== this.currentBranchId,
        );
        if (!otherBranchId) {
            throw new Error(
                'Failed to identify other branch involved in the transaction',
            );
        }

        // Initialize transaction services for both branches
        const thisBranchTransactionService = this.initializeTransactionService(
            this.currentBranchId,
        );
        const otherBranchTransactionService =
            this.initializeTransactionService(otherBranchId);

        // Determine the branch codes for the "branch and division" accounts
        let myBranchCode: string, otherBranchCode: string;
        this.drAccounts.concat(this.crAccounts).forEach((account) => {
            if (account.branch_id === this.currentBranchId)
                myBranchCode = account.branchCode;
            if (account.branch_id === otherBranchId)
                otherBranchCode = account.branchCode;
        });

        const myBranchAndDivisionAccountCode = `${otherBranchCode} ${BRANCH_AND_DIVISIONS} for ${myBranchCode}`;
        const otherBranchAndDivisionAccountCode = `${myBranchCode} ${BRANCH_AND_DIVISIONS} for ${otherBranchCode}`;

        const myBranchAndDivisionAccountStructure =
            await this.getAccountStructure(myBranchAndDivisionAccountCode, 0);
        const otherBranchAndDivisionAccountStructure =
            await this.getAccountStructure(
                otherBranchAndDivisionAccountCode,
                0,
            );

        // Process transactions, ensuring that "branch and division" accounts are appropriately used
        for (const account of this.drAccounts) {
            if (account.branch_id === this.currentBranchId) {
                thisBranchTransactionService.pushToDrAccounts(
                    account,
                    account.amount,
                );
            } else {
                thisBranchTransactionService.pushToDrAccounts(
                    myBranchAndDivisionAccountStructure,
                    account.amount,
                );
                otherBranchTransactionService.pushToCrAccounts(
                    otherBranchAndDivisionAccountStructure,
                    account.amount,
                );
                otherBranchTransactionService.pushToDrAccounts(
                    account,
                    account.amount,
                );
            }
        }

        for (const account of this.crAccounts) {
            if (account.branch_id === this.currentBranchId) {
                thisBranchTransactionService.pushToCrAccounts(
                    account,
                    account.amount,
                );
            } else {
                thisBranchTransactionService.pushToCrAccounts(
                    myBranchAndDivisionAccountStructure,
                    account.amount,
                );
                otherBranchTransactionService.pushToDrAccounts(
                    otherBranchAndDivisionAccountStructure,
                    account.amount,
                );
                otherBranchTransactionService.pushToCrAccounts(
                    account,
                    account.amount,
                );
            }
        }

        // if (thisBranchTransactionService.getCrSize() == 0) {
        //     thisBranchTransactionService.pushToCrAccounts(
        //         myBranchAndDivisionAccountStructure,
        //         thisBranchTransactionService.getDrSum(),
        //     );
        // } else {
        //     thisBranchTransactionService.pushToDrAccounts(
        //         myBranchAndDivisionAccountStructure,
        //         thisBranchTransactionService.getCrSum(),
        //     );
        // }
        //
        // if (otherBranchTransactionService.getCrSize() == 0) {
        //     otherBranchTransactionService.pushToCrAccounts(
        //         otherBranchAndDivisionAccountStructure,
        //         otherBranchTransactionService.getDrSum(),
        //     );
        // } else {
        //     otherBranchTransactionService.pushToDrAccounts(
        //         otherBranchAndDivisionAccountStructure,
        //         otherBranchTransactionService.getCrSum(),
        //     );
        // }

        // Executing transactions for both branches
        const transactionId = await thisBranchTransactionService.execute();
        await otherBranchTransactionService.execute();

        return transactionId;
    }

    initializeTransactionService(branchId: number): TransactionContext {
        const trans = new TransactionContext(
            this.transactionModel,
            this.transactionRowModel,
            this.accountModel,
            this.voucherService,
            this.transactionTypeModel,
            this.helperService,
            this.hooksService,
            this.sequelizeTransaction,
            {
                transactionTypeId: this.transactionTypeId,
                branchId: branchId,
                narration: this.narration,
                transactionDate: this.transactionDate,
                staff_id: this.staff_id,
                onlyTransaction: this.onlyTransaction,
                reference_id: this.reference_id,
                transaction_reference_type: this.transaction_reference_type,
                transaction_reference: this.transaction_reference,
            },
            this.uuid,
        );

        trans.setInvoiceNumber(this.invoiceNumber, this.is_sales_invoice);

        return trans;
    }

    // private isValidTransaction(): boolean {
    //     const drTotal = this.drAccounts.reduce(
    //         (sum, { amount }) => sum + amount,
    //         0,
    //     );
    //     console.log('drTotal', drTotal);
    //     const crTotal = this.crAccounts.reduce(
    //         (sum, { amount }) => sum + amount,
    //         0,
    //     );
    //     console.log('crTotal', crTotal);
    //     return (
    //         drTotal === crTotal &&
    //         !(
    //             this.allDebitAccountsAreMine &&
    //             this.allCreditAccountsAreMine &&
    //             this.otherBranchesInvolved.size > 0
    //         ) &&
    //         !(this.otherBranchesInvolved.size > 1)
    //     );
    // }
    private isValidTransaction(): boolean {
        // Convert to cents (integers) to avoid floating point issues
        const drTotal = Math.round(
            this.drAccounts.reduce((sum, { amount }) => sum + amount, 0) * 100,
        );
        console.log('drTotal', drTotal / 100);

        const crTotal = Math.round(
            this.crAccounts.reduce((sum, { amount }) => sum + amount, 0) * 100,
        );
        console.log('crTotal', crTotal / 100);
        // console.log('crTotal', crTotal);

        const accountBranches = new Set(
            this.drAccounts
                .map((acc) => acc.branch_id)
                .concat(this.crAccounts.map((acc) => acc.branch_id)),
        );

        return drTotal === crTotal && accountBranches.size <= 2;
    }

    public setInvoiceNumber(
        invoiceNumber: number,
        is_sales_invoice = false,
    ): void {
        this.invoiceNumber = invoiceNumber;
        this.is_sales_invoice = is_sales_invoice;
    }

    public clearRunningTransaction(): void {
        this.drAccounts = [];
        this.crAccounts = [];
        this.onlyTransaction = false;
        this.createCalled = false;
        this.allDebitAccountsAreMine = true;
        this.allCreditAccountsAreMine = true;
        this.otherBranchesInvolved = new Set();
        this.executed = false;

        this.transactionTypeId = undefined;
        this.narration = undefined;
        this.transactionDate = undefined;
        this.onlyTransaction = false;
        this.currentBranchId = undefined;
        // this.sequelizeTransaction = undefined;
        this.staff_id = undefined;
        this.reference_id = undefined;
        this.transaction_reference_type = undefined;
        this.transaction_reference = undefined;
        this.uuid = undefined;
        this.invoiceNumber = null;
    }
}
