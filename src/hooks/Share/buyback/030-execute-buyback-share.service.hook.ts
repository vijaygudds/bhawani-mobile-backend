import { Injectable } from '@nestjs/common';
import { BeforeActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { Sequelize } from 'sequelize-typescript';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { HelperService } from '../../../helper/helper.service';
import Share from 'src/models/Share';
import { SharePurchaseDataDTO } from '../share-create.dto';
import { ShareService } from 'src/share/share.service';
import { Op, Transaction, where } from 'sequelize';
import ShareCertificate from 'src/models/ShareCertificate';
import { SPACE, TRA_SHARE_BUYBACK } from 'src/dto/constants';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';
import ShareHistory from 'src/models/ShareHistory';
import { TransactionService } from 'src/transaction/transaction.service';
import SMAccount from 'src/models/Accounts/SM/SMAccount';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { Member } from 'src/models/Member';
import { Console } from 'console';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Injectable()
export class ExecuteShareCertificateAndShareTransferHook extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private helperService: HelperService,
        private shareService: ShareService,
        private transactionService: TransactionService,
        @InjectModel(SMAccount)
        private accountModel: typeof SMAccount,
        @InjectModel(LoanAccount)
        private loanModel: typeof LoanAccount,
        @InjectModel(ShareCertificate)
        private shareCertificateModel: typeof ShareCertificate,
        @InjectModel(Share)
        private shareModel: typeof Share,
        @InjectModel(ShareHistory)
        private shareHistoryModel: typeof ShareHistory,
        @InjectModel(Member)
        private memberModel: typeof Member,
        private qnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<
            SMAccount,
            SharePurchaseDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ) {
        console.log('MarkDeactivated ', previousData.data.MarkDeactivated);
        console.log('SM ACCOUNT ', previousData.data.debit_account);
        console.log(
            'MarkDeactivatedLoanAccount ',
            previousData.data.MarkDeactivatedLoanAccount,
        );
        // console.log('Loan ACCOUNT ', previousData.data.deposit_in_account);
        // throw new Error('MarkDeactivatedAccount');
        const currentMemberId = previousData.data.debit_account.member.id;
        const transferAmount = previousData.data.Amount;
        // const transferShareCount = Math.floor(transferAmount / 100); // Assuming 100 Rs per share
        const transferShareCount =
            await this.shareService.convertAmountToNumber(transferAmount); // Assuming 100 Rs per share
        let sharesToProcess = transferShareCount;

        try {
            const activeShares = await this.shareModel.findAll({
                where: { current_member_id: currentMemberId },
                order: [['id', 'ASC']],
                // limit: transferShareCount,
                transaction,
            });
            console.log('transferShareCount', transferShareCount);
            console.log('activeShares', activeShares.length);
            console.log(
                'previousData.data.MarkDeactivated',
                previousData.data.MarkDeactivated,
            );

            let lastCertificateId = null;
            const deactivateCertificates = {};
            const deactivateCertificatesArray = [];
            const deactivateSharesArray = [];
            for (const share of activeShares) {
                if (sharesToProcess <= 0) break; // Stop if no more shares need to be processed

                // Transfer share
                console.log('before sharesToProcess', sharesToProcess);
                // share.current_member_id = newMemberId;
                // await share.save({ transaction });
                sharesToProcess--;
                lastCertificateId = share.share_certificate_id; // Keep track of the last certificate processed

                console.log('After sharesToProcess', sharesToProcess);
                if (!deactivateCertificates[share.share_certificate_id]) {
                    deactivateCertificates[share.share_certificate_id] = 0;
                }
                deactivateCertificates[share.share_certificate_id]++;

                if (
                    !deactivateCertificatesArray.includes(
                        share.share_certificate_id,
                    )
                ) {
                    deactivateCertificatesArray.push(
                        share.share_certificate_id,
                    );
                }
                if (!deactivateSharesArray.includes(share.id)) {
                    deactivateSharesArray.push(share.id);
                }
                // share.ActiveStatus = false;
                // share.status = 'Transferred';
                // await share.save({ transaction });

                // Record transfer history
                // await this.shareHistoryModel.create(
                //     {
                //         member_id: currentMemberId,
                //         share_id: share.id,
                //         from_date: new Date(),
                //         share_certificate_id: share.share_certificate_id,
                //     },
                //     { transaction },
                // );
            }

            if (sharesToProcess > 0) {
                // Not enough shares were available to transfer the requested amount
                throw new Error(
                    'Not enough shares available to complete the transfer.',
                );
            }

            // Handle the last certificate if it was partially used
            console.log('lastCertificateID', lastCertificateId);
            console.log('deactivateCertificates', deactivateCertificates);
            console.log(
                'deactivateCertificatesArrat',
                deactivateCertificatesArray,
            );
            console.log('deactivate SharerArry', deactivateSharesArray);

            if (lastCertificateId !== null) {
                // Check if there are remaining shares under the last certificate
                const remainingShares = await this.shareModel.count({
                    where: {
                        id: {
                            [Op.notIn]: deactivateSharesArray, // Exclude deactivated share IDs
                        },
                        share_certificate_id: lastCertificateId,
                        current_member_id: currentMemberId, // Remaining shares would still be associated with the old member
                        ActiveStatus: 1,
                    },
                    transaction,
                });
                console.log('remainingShares', remainingShares);
                if (remainingShares > 0) {
                    // Issue a new certificate for the remaining shares for the old member
                    const newCertificateForOldMember =
                        await this.shareService.generateNextShareCertificate(
                            currentMemberId,
                            previousData.user,
                            transaction,
                        );
                    console.log(
                        'newCertificateForOldMember',
                        newCertificateForOldMember,
                    );
                    // Update remaining shares to the new certificate
                    for (
                        let allotShare = 0;
                        allotShare < remainingShares;
                        allotShare++
                    ) {
                        const oldMemberExtraShare =
                            await this.shareService.createNewShare(
                                currentMemberId,
                                newCertificateForOldMember,
                                previousData.user,
                                transaction,
                            );
                        console.log('oldMemberExtraShare', oldMemberExtraShare);
                        await this.shareHistoryModel.create(
                            {
                                member_id: currentMemberId,
                                share_id: oldMemberExtraShare.id,
                                from_date: new Date(),
                                share_certificate_id:
                                    oldMemberExtraShare.share_certificate_id,
                            },
                            { transaction },
                        );
                    }
                }

                // Optionally, deactivate the old certificate if necessary
                // Depending on your logic, you may want to mark the old certificate in some way
            }
            await this.shareModel.update(
                {
                    ActiveStatus: false,
                    status: 'Withdrawal',
                },
                {
                    where: {
                        share_certificate_id: deactivateCertificatesArray,
                    },
                    transaction,
                },
            );
            await this.shareCertificateModel.update(
                {
                    ActiveStatus: false,
                    status: 'Withdrawal',
                },
                { where: { id: deactivateCertificatesArray }, transaction },
            );
            const narration = previousData.data.narration
                ? previousData.data.narration
                : TRA_SHARE_BUYBACK +
                  SPACE +
                  previousData.data.debit_account.AccountNumber;
            const trans = this.transactionService.createNewTransaction(
                await this.transactionService.getTransactionTypeId(
                    TRA_SHARE_BUYBACK,
                ),
                previousData.user.branch_id,
                narration,
                previousData.user.workingDate.toString(false),
                previousData.user.id,
                false,
                transaction,
                previousData.data.debit_account.id,
                previousData.data.transaction_reference_type,
                previousData.data.transaction_reference,
            );
            await trans.addDebitAccount(
                previousData.data.debit_account.AccountNumber,
                previousData.data.Amount,
            );
            await trans.addCreditAccount(
                previousData.data.deposit_in_account.AccountNumber,
                previousData.data.Amount,
            );
            await trans.execute();
            // throw new Error('vkdjfjghd');
            if (previousData.data.MarkDeactivated) {
                const sm = await this.accountModel.findOne({
                    where: { id: previousData.data.debit_account.id },
                    transaction,
                });
                sm.ActiveStatus = false;
                sm.MaturedStatus = true;
                await sm.save({ transaction });
                const smMember = await this.memberModel.findOne({
                    where: {
                        id: previousData.data.debit_account.member.id,
                        is_active: true,
                    },
                    transaction,
                });
                if (!smMember) {
                    throw new ValidationException({
                        debit_account: [
                            'Debit Account Member NOt Loaded, Please check Member is Active Or Not',
                        ],
                    });
                }
                // console.log('sm', sm);
                // console.log('smMember', smMember);
                // throw new Error('vlkdfjg');
                smMember.is_active = false;
                await smMember.save({ transaction });
            }
            if (previousData.data.MarkDeactivatedLoanAccount) {
                const LoanAccount = await this.loanModel.findOne({
                    where: {
                        id: previousData.data.deposit_in_account.id,
                        scheme_type: 'Loan',
                    },
                    transaction,
                });
                LoanAccount.ActiveStatus = false;
                LoanAccount.MaturedStatus = true;
                await LoanAccount.save({ transaction });
                const loanMember = await this.memberModel.findOne({
                    where: {
                        id: previousData.data.debit_account.member.id,
                        is_active: true,
                    },
                });
                console.log('loanMember', loanMember);
                loanMember.is_active = false;
                await loanMember.save({ transaction });
            }
        } catch (error) {
            // Handle errors...
            throw new Error(
                'Failed to execute share transfer: ' + error.message,
            );
        }
        return previousData;
    }
}
