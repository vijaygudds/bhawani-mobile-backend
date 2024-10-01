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

@Injectable()
export class ExecuteDealerAccountStatementHook extends BaseHook {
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
                        'reference_id',
                    ],
                },
                {
                    model: Account,
                    as: 'referenceAccount',
                    attributes: ['id', 'AccountNumber'],
                    include: [
                        {
                            model: Member,
                            as: 'member',
                            attributes: [
                                'id',
                                'name',
                                'FatherOrHusbandName',
                                'member_no',
                                'CurrentAddress',
                            ],
                        },
                    ],
                },
                {
                    model: Account,
                    as: 'account',
                    attributes: ['id', 'AccountNumber'],
                    include: [
                        {
                            model: Member,
                            as: 'member',
                            attributes: [
                                'id',
                                'name',
                                'FatherOrHusbandName',
                                'member_no',
                                'CurrentAddress',
                            ],
                        },
                    ],
                },
            ],
            where: {
                account_id: account.id,
                created_at: {
                    [Op.gte]: from_date,
                    [Op.lte]: to_date + ' 23:59:59',
                },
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
            accountMember: member,
            sm: memberSM,
            jointMemberData: jointMemberArrayRecord,
        };
    }
}
