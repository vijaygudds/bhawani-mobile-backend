import { Injectable } from '@nestjs/common';
import { Op, Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { UserDTO } from 'src/dto/user-token.dto';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';
import { FilesService } from 'src/files/files.service';
import Agent from 'src/models/Agent';
import JointMember from 'src/models/JointMember';
import AccountGuarantors from 'src/models/AccountGuarantor';
import AccountDocuments from 'src/models/AccountDocuments';
import AgentGuarantor from 'src/models/AgentGuarantor';
import PendingLoanAccount from 'src/models/Accounts/Loan/PendingLoanAccount';

@Injectable()
export class BeforeDeleteMemberCheckRelatedAccounts extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(AccountDocuments)
        private docModel: typeof AccountDocuments,
        @InjectModel(Agent)
        private agentModel: typeof Agent,
        @InjectModel(JointMember)
        private jointMember: typeof JointMember,
        @InjectModel(AccountGuarantors)
        private guarantorModel: typeof AccountGuarantors,
        @InjectModel(AgentGuarantor)
        private agentGuarantorModel: typeof AgentGuarantor,
        @InjectModel(PendingLoanAccount)
        private pendingLoan: typeof PendingLoanAccount,
        private qnatkControllerService: BhawaniQnatkControllerService,
        private fileService: FilesService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('member', previousData.data);
        const accounts = await this.accountModel.findAll({
            where: {
                member_id: previousData.data.id,
            },
            transaction,
        });

        if (accounts.length > 0) {
            console.log('accounts', accounts);
            throw new ValidationException({
                account_id: ['Member already have Accounts'],
            });
        }
        const coApplicant = await this.accountModel.findAll({
            where: {
                'extra_info.co_applicant': previousData.data.id,
            },
            transaction,
        });

        if (coApplicant.length > 0) {
            throw new ValidationException({
                account_id: ['Member is Co-Applicant In Account'],
            });
        }

        // load all documents
        const documents = await this.docModel.findAll({
            where: { member_id: previousData.data.id },
            transaction,
        });

        for (const doc of documents) {
            // in loop delete like below
            await this.qnatkControllerService.executeAction<UserDTO>(
                'AccountDocument',
                'delete',
                { id: doc.id },
                previousData.user,
                false,
                transaction,
            );
        }

        const JoinMem = await this.jointMember.findAll({
            where: { member_id: previousData.data.id },
            transaction,
        });
        if (JoinMem.length > 0) {
            throw new ValidationException({
                account_id: ['Member is In Joint Accounts '],
            });
        }
        const guarantor = await this.guarantorModel.findAll({
            where: { member_id: previousData.data.id },
            transaction,
        });
        if (guarantor.length > 0) {
            throw new ValidationException({
                account_id: ['Member is In Guarantor In Accounts '],
            });
        }
        const agent = await this.agentModel.findAll({
            where: { member_id: previousData.data.id },
            transaction,
        });
        if (agent.length > 0) {
            throw new ValidationException({
                account_id: ['Member is Agent '],
            });
        }
        const agentGuarantor = await this.agentGuarantorModel.findAll({
            where: { member_id: previousData.data.id },
            transaction,
        });
        if (agentGuarantor.length > 0) {
            throw new ValidationException({
                account_id: ['Member is Agent Guarantor '],
            });
        }
        const pendingAcc = await this.pendingLoan.findAll({
            where: { member_id: previousData.data.id },
            transaction,
        });
        if (pendingAcc.length > 0) {
            throw new ValidationException({
                account_id: ['Member is In Pending Loan Account '],
            });
        }

        if (previousData.data.photo_image) {
            await this.fileService.deleteFile(previousData.data.photo_image);
        }

        if (previousData.data.doc_image) {
            await this.fileService.deleteFile(previousData.data.doc_image);
        }

        // throw new Error('Member Delete');
        return previousData;
    }
}
