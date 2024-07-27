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
                agent_id: previousData.data.id,
            },
            transaction,
        });

        if (accounts.length > 0) {
            console.log('accounts', accounts);
            throw new ValidationException({
                account_id: ['Agent already have Accounts'],
            });
        }
        const sponsor = await this.agentModel.findAll({
            where: { sponsor_id: previousData.data.id },
            transaction,
        });
        if (sponsor.length > 0) {
            throw new ValidationException({
                sponsor_id: [' Agent is Sponsor'],
            });
        }

        const pendingAcc = await this.pendingLoan.findAll({
            where: { agent_id: previousData.data.id },
            transaction,
        });
        if (pendingAcc.length > 0) {
            throw new ValidationException({
                agent: ['Agent is In Pending Loan Account '],
            });
        }

        // load all documents
        const documents = await this.docModel.findAll({
            where: { agent_id: previousData.data.id },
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

        await this.agentGuarantorModel.destroy({
            where: { agent_id: previousData.data.id },
            transaction,
        });

        // throw new Error('Member Delete');
        return previousData;
    }
}
