import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Op, Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import {
    TRA_JV_ENTRY,
    TRA_OTHER_AMOUNT,
    TRA_OTHER_AMOUNT_RECEIVED,
    TRA_PENAL_INTEREST_AMOUNT_DEPOSIT,
    TRA_PENALTY_AMOUNT_RECEIVED,
} from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { InjectModel } from '@nestjs/sequelize';
import Premium from 'src/models/Premium';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { HelperService } from 'src/helper/helper.service';
import TransactionType from '../../../../models/TransactionType';

@Injectable()
export class updatePremiumTablesAfterLoanAccountAmountDeposit extends BaseHook {
    priority = 2;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        private readonly helperService: HelperService,

        @InjectModel(Premium) private premiumModel: typeof Premium,
        @InjectModel(AccountTransactionRow)
        private transactionRowModel: typeof AccountTransactionRow,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            LoanAccount,
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<LoanAccount, AccountDepositDataDTO, UserDTO>
    > {
        console.log('file 3');
        if (previousData.data.gstEntry) return previousData;

        console.log('file 3 in');
        // console.log('previousData-PayPremium => ', previousData.data);
        await this._validateData(previousData.data, AccountDepositDataDTO);
        // console.log(
        //     'previousModelInstance-deposit => ',
        //     previousData.modelInstance,
        // );
        const paidEMI = await this.premiumModel.count({
            where: {
                account_id: previousData.modelInstance.id,
                Paid: {
                    [Op.ne]: 0,
                },
            },
            transaction,
        });
        const emi = await this.premiumModel.findOne({
            where: {
                account_id: previousData.modelInstance.id,
            },
            attributes: ['Amount'],
            transaction,
        });
        const rate = previousData.modelInstance.scheme_json.Interest;

        const NumberOfPremiums = previousData.modelInstance.scheme_json
            .NumberOfPremiums as number;

        const tranPenaltyAndOtherAmtReceived =
            (await this.transactionRowModel.findOne({
                attributes: [
                    [
                        this.sequelize.fn(
                            'SUM',
                            this.sequelize.col('amountCr'),
                        ),
                        'crSum',
                    ],
                ],
                include: [
                    {
                        model: TransactionType,
                        as: 'transactionType',
                        attributes: [],
                        where: {
                            name: [
                                TRA_PENALTY_AMOUNT_RECEIVED,
                                TRA_OTHER_AMOUNT_RECEIVED,
                                TRA_JV_ENTRY,
                                TRA_OTHER_AMOUNT,
                                TRA_PENAL_INTEREST_AMOUNT_DEPOSIT,
                            ],
                        },
                    },
                ],
                where: {
                    account_id: previousData.modelInstance.id,
                },
                transaction,
            })) as AccountTransactionRow & { crSum: number };
        console.log(
            'tranPenaltyAndOtherAmtReceived===> ',
            tranPenaltyAndOtherAmtReceived.dataValues.crSum,
        );
        const trGSTCharges = (await this.transactionRowModel.findOne({
            attributes: [
                [
                    this.sequelize.fn('SUM', this.sequelize.col('amountCr')),
                    'crSum',
                ],
            ],
            include: [
                {
                    model: TransactionType,
                    as: 'transactionType',
                    attributes: [],
                    where: {
                        name: [
                            'Visit Charge',
                            'LEGAL NOTICE CHARGE RECEIVED',
                            'CHEQUE RETURN CHARGES RECEIVED',
                            'VECHICLE GODOWN RENT RECEIVED',
                            'LEGAL EXPENSES RECEIVED',
                            'LEGAL NOTICE SENT FOR BIKE AUCTION CHARGE RECEIVED',
                            'FINAL RECOVERY NOTICE CHARGE RECEIVED',
                            'CHEQUE RETURN NOTICE CHARGE RECEIVED',
                            'SOCIETY NOTICE CHARGE RECEIVED',
                            'INSURANCE PROCESSING FEES',
                            'NACH REGISTRATION FEES CHARGE RECEIVED',
                            'NACH TRANSACTION FILE CANCELING CHARGE RECEIVED',
                            'NOC HANDLING CHARGE',
                            'FILE CANCEL CHARGE RECEIVED',
                            'PRINTING & STATIONERY CHARGE RECEIVED',
                            'GST OTHER CHARGE RECEIVED',
                            // 'OTHER AMOUNT',
                        ],
                    },
                },
            ],
            where: {
                account_id: previousData.modelInstance.id,
            },
            transaction,
        })) as AccountTransactionRow & { crSum: number };
        console.log('trGSTCharges===> ', trGSTCharges.dataValues.crSum);

        const interest = Math.floor(
            (emi.Amount * NumberOfPremiums -
                previousData.modelInstance.Amount) /
                NumberOfPremiums,
        );
        console.log('NumberOfPremiums ===> ', NumberOfPremiums);
        // console.log('previousData.model ===> ', previousData.modelInstance);
        console.log('Interest ===> ', interest);
        const premiumAmountAdjusted = paidEMI * emi.Amount;
        console.log('PaidEMI ===> ', paidEMI);
        console.log('Emi AMount ===> ', emi.Amount);
        console.log('premiumAmountAdjusted ===> ', premiumAmountAdjusted);
        let amountForPremiums =
            previousData.modelInstance.CurrentBalanceCr -
            tranPenaltyAndOtherAmtReceived.dataValues.crSum -
            premiumAmountAdjusted;
        amountForPremiums -= trGSTCharges.dataValues.crSum;
        amountForPremiums = Math.round(Number(amountForPremiums));
        console.log('amountForPremiums ===> ', amountForPremiums);
        const premiumsSubmitted = Math.floor(amountForPremiums / emi.Amount);
        console.log('premiumsSubmitted ===> ', premiumsSubmitted);
        console.log(
            'tranPenaltyAndOtherAmtReceived.dataValues.crSum ===> ',
            tranPenaltyAndOtherAmtReceived.dataValues.crSum,
        );
        console.log(
            'previousData.modelInstance.CurrentBalanceCr ===> ',
            previousData.modelInstance.CurrentBalanceCr,
        );
        console.log('amount forPremiums ===> ', amountForPremiums);
        // throw new Error('Loan Pay emi ');
        if (premiumsSubmitted > 0) {
            const premiumsToUpdate = await this.premiumModel.findAll({
                where: {
                    account_id: previousData.modelInstance.id,
                    Paid: false,
                },
                order: [['id', 'ASC']],
                limit: premiumsSubmitted,
                transaction,
            });

            // console.log(
            //     'previousData.modelInstance',
            //     previousData.modelInstance.created_at,
            // );

            // throw new Error('just stop'); // save file.. main save nahi kar pa raha
            for (const premium of premiumsToUpdate) {
                premium.PaidOn = previousData.user.workingDate.toString(
                    false,
                ) as unknown as any;
                // premium.PaidOn = this.helperService
                //     .dateSystem(previousData.modelInstance.createdAt)
                //     .getDate();
                premium.Paid = 1;
                await premium.save({
                    transaction,
                });
            }
        }
        // Check for last EMI with tolerance of 15 rupees
        const remainingUnpaidPremiums = await this.premiumModel.count({
            where: {
                account_id: previousData.modelInstance.id,
                Paid: false,
            },
            transaction,
        });

        // If only one unpaid premium remains (last EMI)
        if (remainingUnpaidPremiums === 1) {
            const remainingAmount =
                amountForPremiums - premiumsSubmitted * emi.Amount;
            const shortfall = emi.Amount - remainingAmount;

            // If shortfall is within 15 rupees tolerance, mark last EMI as paid
            if (remainingAmount > 0 && shortfall <= 20 && shortfall >= 0) {
                const lastPremium = await this.premiumModel.findOne({
                    where: {
                        account_id: previousData.modelInstance.id,
                        Paid: false,
                        // PremiumNo: NumberOfPremiums, // Directly last premium number check karo
                    },
                    order: [['id', 'DESC']],
                    transaction,
                });

                if (lastPremium) {
                    console.log('lastPremium', lastPremium);
                    lastPremium.PaidOn = previousData.user.workingDate.toString(
                        false,
                    ) as unknown as any;
                    lastPremium.Paid = 1;
                    await lastPremium.save({
                        transaction,
                    });
                    console.log(
                        `Last EMI marked as paid with shortfall of ${shortfall} rupees`,
                    );
                }
            }
        }
        console.log('premiumsSubmitted', premiumsSubmitted);
        console.log('remainingUnpaidPremiums', remainingUnpaidPremiums);
        // throw new Error('vxcvjxclvjvlj');
        return previousData;
    }
}
