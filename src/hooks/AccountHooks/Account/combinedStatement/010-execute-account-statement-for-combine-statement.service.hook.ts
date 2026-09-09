import { Injectable } from '@nestjs/common';
import { BeforeActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { Op } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from 'src/dto/user-token.dto';
import { HelperService } from '../../../../helper/helper.service';
import { Sequelize } from 'sequelize-typescript';
import Account from '../../../../models/Account';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransactionRow } from '../../../../models/AccountTransactionRow';
import { Member } from 'src/models/Member';
import SMAccount from 'src/models/Accounts/SM/SMAccount';
import JointMember from 'src/models/JointMember';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { error } from 'console';

@Injectable()
export class ExecuteAccountStatementForCombinedStatementHook extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private helperService: HelperService,
        @InjectModel(AccountTransactionRow)
        private accountTransactionRow: typeof AccountTransactionRow,
        @InjectModel(Member)
        private memberModel: typeof Member,
        @InjectModel(SMAccount)
        private smAccountModel: typeof SMAccount,
        @InjectModel(JointMember)
        private joinMemberModel: typeof JointMember,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<Account, any, UserDTO>,
    ) {
        // throw new Error('Combined Statememt');
        const account = previousData.modelInstance;
        const member = await this.memberModel.findOne({
            where: { id: account.member_id },
        });
        const memberSM = await this.smAccountModel.findOne({
            where: {
                member_id: account.member_id,
                // ActiveStatus: true,
            },
            limit: 1,
        });
        let jointMemberArray = {};
        let jointMemberArrayRecord = {};
        if (account.ModeOfOperation === 'Joint') {
            const accJointMember = await this.joinMemberModel.findAll({
                where: {
                    account_id: account.id,
                },
            });

            // Extract member_ids from accJointMember
            jointMemberArray = accJointMember.map((item) => item.member_id);

            // Find members in memberModel with IDs in jointMemberArray
            const jointMembers = await this.memberModel.findAll({
                where: {
                    id: jointMemberArray,
                },
            });
            // Extract member_ids from accJointMember
            jointMemberArrayRecord = jointMembers.map((jMember) => jMember);

            // Now 'members' contains all members associated with the joint account
        }
        // console.log('jointMemberArray', jointMemberArray);
        console.log('jointMemberArrayRecord', jointMemberArrayRecord);
        // console.log('account', account);
        const from_date = previousData.data.from_date;
        const to_date = this.helperService
            .dateSystem(previousData.data.to_date)
            .toString();

        const openingTransactionCr = await this.accountTransactionRow.sum(
            'amountCr',
            {
                where: {
                    account_id: account.id,
                    created_at: {
                        [Op.lt]: from_date,
                    },
                    transaction_type_id: {
                        [Op.notIn]: [
                            66, /* 65, */ 68, 69, 70, /* 71, */ 75, 77, 78, 80,
                            81, 82, 83, 84, 86, 87, /* 13, */ 92, 93, 94, 95,
                            96, 97,
                        ],
                    },
                },
            },
        );

        const openingTransactionDr = await this.accountTransactionRow.sum(
            'amountDr',
            {
                where: {
                    account_id: account.id,
                    created_at: {
                        [Op.lt]: from_date,
                    },
                    transaction_type_id: {
                        [Op.notIn]: [
                            66, /* 65, */ 68, 69, 70, /* 71, */ 75, 77, 78, 80,
                            81, 82, 83, 84, 86, 87, /* 13, */ 92, 93, 94, 95,
                            96, 97,
                        ],
                    },
                },
            },
        );

        const accountTransactions = await this.accountTransactionRow.findAll({
            include: [
                {
                    model: AccountTransaction,
                    as: 'transaction',
                    attributes: [
                        'id',
                        'invoice_no',
                        'narration',
                        'voucher_no',
                        'receipt_image',
                        'receipt_date',
                    ],
                },
                {
                    model: Account,
                    as: 'account',
                    attributes: [
                        'id',
                        'AccountNumber',
                        'Group',
                        'scheme_name',
                        'Amount',
                        'ActiveStatus',
                    ],
                },
            ],
            where: {
                account_id: account.id,
                created_at: {
                    [Op.gte]: from_date,
                    [Op.lte]: to_date + ' 23:59:59',
                },
                transaction_type_id: {
                    [Op.notIn]: [
                        66, /* 65, */ 68, 69, 70, /* 71, */ 75, 77, 78, 80, 81,
                        82, 83, 84, 86, 87, 92, 93, 94, 95, 13, 96, 97,
                    ],
                },
                //  65, 70, 68, 77, 86, 80, 83, 84, 71, 66, 75, 78, 69, 82, 81,
                //     87, 8, 28, 31, 18,
                // [Op.and]: [
                //     {
                //         [Op.or]: [
                //             // 31 aur 52 dono ko exclude karke baaki sab normal treat karo
                //             { transaction_type_id: { [Op.notIn]: [31] } },
                //             // 31 ya 52 ho to sirf cutoff date tak allow karo
                //             {
                //                 transaction_type_id: { [Op.in]: [31] },
                //                 // created_at: {
                //                 //     [Op.lte]: '2026-08-31 23:59:59',
                //                 // },
                //             },
                //         ],
                //     },
                // ],
                // },
            },
            order: [['created_at', 'ASC']],
        });
        // Map the results to include the invoice_no directly in the rows
        // const accountTransactionsWithInvoiceNo = accountTransactions.map(
        //     (transactionRow) => {
        //         return {
        //             ...transactionRow.get({ plain: true }),
        //             invoice_no: transactionRow.transaction?.invoice_no,
        //         };
        //     },
        // );
        return {
            openingBalanceCr: account.OpeningBalanceCr + openingTransactionCr,
            openingBalanceDr: account.OpeningBalanceDr + openingTransactionDr,
            transactions: accountTransactions,
            // transactions123: accountTransactionsWithInvoiceNo,
            account: account,
            schemeName: account.scheme_name,
            accountMember: member,
            sm: memberSM,
            jointMemberData: jointMemberArrayRecord,
        };
    }
}
