import { Global, Injectable } from '@nestjs/common';
import {
    BRANCH_TDS_ACCOUNT,
    COLLECTION_CHARGE_PAID_ON,
    COMMISSION_PAID_ON,
    OPENING_COMMISSION,
    PREMIUM_COMMISSION,
    RATE_PER_SHARE,
    SPACE,
    TRA_LOAN_ACCOUNT_AMOUNT_DEPOSIT,
    TRA_PREMIUM_AGENT_COLLECTION_CHARGE_DEPOSIT,
    TRA_PREMIUM_AGENT_COMMISSION_DEPOSIT,
} from 'src/dto/constants';
import { InjectModel } from '@nestjs/sequelize';
import AgentCadre from 'src/models/AgentCadre';
import Agent from '../models/Agent';
import { TransactionService } from '../transaction/transaction.service';
import { Transaction } from 'sequelize';
import { AccountService } from 'src/account/account.service';
import { UserDTO } from 'src/dto/user-token.dto';
import Scheme from 'src/models/Scheme';
import Share from 'src/models/Share';
import ShareCertificate from 'src/models/ShareCertificate';
import ShareHistory from 'src/models/ShareHistory';
import SMAccount from 'src/models/Accounts/SM/SMAccount';
import { share } from 'rxjs';

@Injectable()
export class ShareService {
    constructor(
        @InjectModel(Share) private shareModel: typeof Share,
        @InjectModel(ShareCertificate)
        private shareCertificateModel: typeof ShareCertificate,
        @InjectModel(ShareHistory)
        private shareHistoryModel: typeof ShareHistory,
        @InjectModel(SMAccount) private accountModel: typeof SMAccount,
    ) {}

    async generateNextShareCertificate(
        member_id: number,
        user: UserDTO,
        transaction: Transaction,
    ): Promise<number> {
        const last_certificate: number =
            await this.shareCertificateModel.max('name');
        console.log('last Certificate No ==>', last_certificate);
        let newCertificateNO = last_certificate + 1;
        if (newCertificateNO === null) newCertificateNO = 1;

        console.log('new_certificate==>', newCertificateNO);

        const newCertificate = await this.shareCertificateModel.create({
            name: newCertificateNO,
            current_member_id: member_id,
            status: 'Issued',
            ActiveStatus: true,
            transaction,
        });
        // console.log('newCertificate', newCertificate);
        // throw new Error('newCertificate');
        return newCertificate.id;
    }
    async createNewShare(
        member_id: number,
        share_certificate_id: number,
        user: UserDTO,
        transaction: Transaction,
    ): Promise<Share> {
        const lastShareNo = await this.getLastShareNo(); // Await the result of getLastShareNo()
        const newShare = await this.shareModel.create({
            current_member_id: member_id,
            no: lastShareNo + 1, // Use the resolved value of getLastShareNo()
            status: 'Issued',
            share_certificate_id: share_certificate_id,
            ActiveStatus: true,
            transaction,
        });
        // console.log('newCertificate', newCertificate);
        // throw new Error('newCertificate');
        return newShare;
    }
    async MarkDeactivateShareFromShareCertificateAndMember(
        member_id: number,
        share_certificate_id: number,
        status: string,
        transaction: Transaction,
    ): Promise<void> {
        const shareDeactivate = await this.shareModel.findAll({
            where: {
                current_member_id: member_id,
                share_certificate_id: share_certificate_id,
                status: 'Issued',
                ActiveStatus: true,
                transaction,
            },
        });

        console.log('Deative share count ', shareDeactivate.length);
        // throw new Error('newCertificate');
        // return newCertificate.id;
    }

    async convertAmountToNumber(Amount: number): Promise<number> {
        const finalShareNo = Math.ceil(Amount / RATE_PER_SHARE);
        return finalShareNo;
    }
    async getLastShareNo(): Promise<number> {
        const lastShare: number = await this.shareModel.max('no');
        console.log('last Share No ==>', lastShare);
        return lastShare;
    }
    async getTotalShareCertificate(
        member_id: number,
        transaction: Transaction,
    ): Promise<number> {
        try {
            // Count the number of rows in the share table that match the provided Amount and member_id
            const shareCertificateCount =
                await this.shareCertificateModel.count({
                    where: {
                        current_member_id: member_id,
                    },
                    transaction,
                });

            // Divide the count by 100
            // const result = shareCount / RATE_PER_SHARE;
            // console.error('Error in checkShareCount:', shareCertificateCount);

            return shareCertificateCount;
        } catch (error) {
            // Handle any errors
            console.error('Error in checkShareCount:', error);
            throw error;
        }
    }
    async getMemberShareCertificates(
        currentMemberId: number,
        transaction: Transaction,
    ): Promise<number[]> {
        // if (!Array.isArray(sharesArray)) {
        //     throw new Error('Shares Array must be an array');
        // }

        try {
            // Query the Share table based on the provided share numbers and current member ID
            const sharesCertificate = await this.shareCertificateModel.findAll({
                where: {
                    // no: sharesArray,
                    ActiveStatus: true,
                    current_member_id: currentMemberId,
                },
                transaction,
            });

            // Extract the share_certificate values from the queried rows
            const certificates = sharesCertificate.map(
                (sharesCertificate) => sharesCertificate.id,
            );

            // Remove duplicates from the array of share_certificate values
            const uniqueCertificates = [...new Set(certificates)];

            // console.error(' getCertificates:', uniqueCertificates);
            return uniqueCertificates;
        } catch (error) {
            // Handle any errors
            console.error('Error in getCertificates:', error);
            throw error;
        }
    }
    async getShareCertificate(
        currentMemberId: number,
        transaction: Transaction,
    ): Promise<number[]> {
        try {
            // Query the Share table based on the provided share numbers
            const shares = await this.shareModel.findAll({
                where: {
                    ActiveStatus: true,
                    current_member_id: currentMemberId,
                },
                attributes: ['share_certificate_id'],
                include: [
                    {
                        model: ShareCertificate,
                        where: {
                            ActiveStatus: true,
                        },
                    },
                ],
                transaction,
            });

            // Extract the share_certificate values from the queried rows
            const certificates = shares.map(
                (share) => share.share_certificate_id,
            );

            // Remove duplicates from the array of share_certificate values
            const uniqueCertificates = [...new Set(certificates)];

            return uniqueCertificates;
        } catch (error) {
            // Handle any errors
            console.error('Error in getCertificates:', error);
            throw error;
        }
    }
    async getTotalShareCount(
        Amount: number,
        member_id: number,
        transaction: Transaction,
    ): Promise<number> {
        try {
            // Count the number of rows in the share table that match the provided Amount and member_id
            const shareCount = await this.shareModel.count({
                where: {
                    current_member_id: member_id,
                    // ActiveStatus: true,
                },
                include: [
                    {
                        model: ShareCertificate,
                        // where: {
                        //     ActiveStatus: true,
                        // },
                    },
                ],
                transaction,
            });

            // Divide the count by 100
            // const result = shareCount / RATE_PER_SHARE;
            // console.error('Error in checkShareCount:', shareCount);

            return shareCount;
        } catch (error) {
            // Handle any errors
            console.error('Error in checkShareCount:', error);
            throw error;
        }
    }
    async getShareForCertificate(
        certificateID: number,
        transaction: Transaction,
    ): Promise<number> {
        try {
            // Count the number of rows in the share table that match the provided Amount and member_id
            const shareCount = await this.shareModel.count({
                where: {
                    share_certificate_id: certificateID,
                    ActiveStatus: true,
                },
                transaction,
            });

            // Divide the count by 100
            // const result = shareCount / RATE_PER_SHARE;
            // console.error('getShareForCertificate---- :', shareCount);

            return shareCount;
        } catch (error) {
            // Handle any errors
            console.error('Error in checkShareCount:', error);
            throw error;
        }
    }
}
