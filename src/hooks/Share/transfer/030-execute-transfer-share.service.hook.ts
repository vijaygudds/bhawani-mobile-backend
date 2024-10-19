import { Injectable } from '@nestjs/common';
import { BeforeActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { Sequelize } from 'sequelize-typescript';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { HelperService } from '../../../helper/helper.service';
import { AccountTransactionRow } from '../../../models/AccountTransactionRow';
import Share from 'src/models/Share';
import { SharePurchaseDataDTO } from '../share-create.dto';
import { ShareService } from 'src/share/share.service';
import { Op, Transaction, where } from 'sequelize';
import ShareCertificate from 'src/models/ShareCertificate';
import { SPACE, TRA_SHARE_TRANSFER } from 'src/dto/constants';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';
import { share } from 'rxjs';
import ShareHistory from 'src/models/ShareHistory';
import SMAccount from 'src/models/Accounts/SM/SMAccount';
import { Member } from 'src/models/Member';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Injectable()
export class ExecuteShareCertificateAndShareTransferHook extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private helperService: HelperService,
        private shareService: ShareService,
        @InjectModel(ShareCertificate)
        private shareCertificateModel: typeof ShareCertificate,
        @InjectModel(Member)
        private memberModel: typeof Member,
        @InjectModel(Share)
        private shareModel: typeof Share,
        @InjectModel(SMAccount)
        private smAccountModel: typeof SMAccount,
        @InjectModel(ShareHistory)
        private shareHistoryModel: typeof ShareHistory,
        private qnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<
            Share,
            SharePurchaseDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ) {
        console.log('Mark SM Detactive', previousData.data.MarkDeactivated);

        const currentMemberId = previousData.data.debit_account.member.id;
        const newMemberId = previousData.data.deposit_in_account.member.id;
        const transferAmount = previousData.data.Amount;
        // const transferShareCount = Math.floor(transferAmount / 100); // Assuming 100 Rs per share
        const transferShareCount =
            await this.shareService.convertAmountToNumber(transferAmount); // Assuming 100 Rs per share
        let sharesToProcess = transferShareCount;

        try {
            const activeShares = await this.shareModel.findAll({
                where: { current_member_id: currentMemberId, ActiveStatus: 1 },
                order: [['id', 'ASC']],
                transaction,
            });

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
                    status: 'Transferred',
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
                    status: 'Transferred',
                },
                { where: { id: deactivateCertificatesArray }, transaction },
            );
            // const newMemberCertificate =
            //     await this.shareService.generateNextShareCertificate(
            //         newMemberId,
            //         previousData.user,
            //         transaction,
            //     );
            // for (let i = 0; i < transferShareCount; i++) {
            //     const newMemberShare = await this.shareService.createNewShare(
            //         newMemberId,
            //         newMemberCertificate,
            //         previousData.user,
            //         transaction,
            //     );
            //     await this.shareHistoryModel.create(
            //         {
            //             member_id: newMemberId,
            //             share_id: newMemberShare.id,
            //             from_date: new Date(),
            //             share_certificate_id:
            //                 newMemberShare.share_certificate_id,
            //         },
            //         { transaction },
            //     );
            // }

            // previousData.data.isTransferable = true; // Mark the transfer as successful
            const deposit_record = {
                id: previousData.data.deposit_in_account.id,
                Amount: previousData.data.Amount,
                transaction_type: TRA_SHARE_TRANSFER,
                debit_account: {
                    id: previousData.data.debit_account.id,
                    AccountNumber:
                        previousData.data.debit_account.AccountNumber,
                },
                narration: previousData.data.narration,
                transaction_reference: 'cash',
                transaction_reference_type: '',
            };
            await this.qnatkControllerService.executeAction<UserDTO>(
                'SMAccount',
                'deposit',
                deposit_record,
                previousData.user,
                false,
                transaction,
            );
            if (previousData.data.MarkDeactivated) {
                const sm = await this.smAccountModel.findOne({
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
                });
                if (!smMember) {
                    throw new ValidationException({
                        debit_account: [
                            'Member is Not Loaded or not Active Please Check ',
                        ],
                    });
                }
                smMember.is_active = false;
                await smMember.save({ transaction });
            }
            // throw new Error(`Cannot`);
        } catch (error) {
            // Handle errors...
            throw new Error(
                'Failed to execute share transfer: ' + error.message,
            );
        }
        return previousData;
    }
}
