import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes, Transaction } from 'sequelize';
import { UserDTO } from 'src/dto/user-token.dto';
import { ILACExecute } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { Member } from 'src/models/Member';
import Staff from 'src/models/Staff';
import Premium from 'src/models/Premium';
import { Op } from 'sequelize';
import { AccountService } from 'src/account/account.service';
import { TRA_PENALTY_ACCOUNT_AMOUNT_DEPOSIT } from 'src/dto/constants';
import AccountGuarantors from 'src/models/AccountGuarantor';
import Document from 'src/models/Document';
import AccountDocuments from 'src/models/AccountDocuments';

@Injectable()
export class AccountForPrint extends BaseHook {
    constructor(
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(Premium) private premiumModel: typeof Premium,
        @InjectModel(Member) private memberModel: typeof Member,
        @InjectModel(Document) private documentAllModel: typeof Document,
        @InjectModel(AccountDocuments)
        private submittedDocument: typeof AccountDocuments,
        @InjectModel(AccountGuarantors)
        private guarantorModel: typeof AccountGuarantors,
        private accountService: AccountService,
    ) {
        super();
    }
    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        const AccountNumbers = (previousData.fetchOptions.where as any)
            .AccountNumbers;

        const accounts = await this.accountModel.findAll({
            // attributes: [
            // 'id',
            // 'AccountNumber',
            // 'member_id',
            // 'agent_id',
            // 'Amount',
            // 'branch_id',
            // 'staff_id',
            // 'created_at',
            // ],
            include: [
                {
                    model: Member,
                    as: 'member',
                    // attributes: [
                    //     'id',
                    //     'name',
                    //     'FatherOrHusbandName',
                    //     'CurrentAddress',
                    //     'PermanentAddress',
                    // ],
                    include: [
                        {
                            model: Account,
                            as: 'accounts',
                            attributes: ['id', 'AccountNumber'],
                            where: { account_type: 'SM', ActiveStatus: true },
                        },
                    ],
                },
                {
                    model: Staff,
                    as: 'staff',
                    attributes: ['id', 'name'],
                },
            ],
            where: {
                AccountNumber: { [Op.in]: AccountNumbers }, // Use the array of account numbers here
            },
        });

        const accountsJson = [];
        for (const account of accounts) {
            const accJson = account.toJSON();
            accJson.totalEmiCount = await this.accountService.getPremiumsCount(
                accJson.id,
                transaction,
            );
            accJson.PaidEmiCount =
                await this.accountService.getPaidPremiumsCount(
                    accJson,
                    previousData.user.workingDate.toString(),
                    transaction,
                );
            accJson.dueEmiCount = await this.accountService.getDuePremiumsCount(
                accJson,
                previousData.user.workingDate.toString(),
            );
            accJson.overdue_premium_count =
                await this.accountService.getOverDuePremiumsCount(
                    accJson,
                    previousData.user.workingDate.toString(),
                );
            accJson.DuePremiumsAmount =
                await this.accountService.getDuePremiumsAmount(accJson);
            console.log('duePremiumsAmount:', accJson.duePremiumsAmount); // Debugging output
            accJson.OverDuePremiumsAmount =
                await this.accountService.getDuePremiumsAmount(
                    accJson,
                    previousData.user.workingDate.toString(),
                );
            accJson.dueDateDay = await this.accountService.getDueDateDay(
                accJson.id,
                transaction,
            );
            accJson.lastPremiumDueDate =
                await this.accountService.getLastPremiumDate(
                    accJson.id,
                    transaction,
                );
            accJson.emi_amount = await this.accountService.getPremiumAmount(
                accJson.id,
                transaction,
            );
            accJson.due_panelty = await this.accountService.getDuePenality(
                accJson.id,
                TRA_PENALTY_ACCOUNT_AMOUNT_DEPOSIT,
                transaction,
            );
            accJson.other_charges = await this.accountService.getOtherCharges(
                accJson.id,
                transaction,
            );
            accJson.OtherReceived = await this.accountService.getOtherReceived(
                accJson,
                transaction,
                previousData.user.workingDate.toString(),
            );
            accJson.totalDueAmount =
                accJson.DuePremiumsAmount +
                accJson.due_panelty +
                accJson.other_charges;
            accJson.total_overdue_amount =
                accJson.OverDuePremiumsAmount +
                accJson.due_panelty +
                accJson.other_charges;
            const guarantor = await this.guarantorModel.findOne({
                where: { account_id: accJson.id },
                limit: 1,
                transaction,
            });
            accJson.guarantor = await this.memberModel.findOne({
                where: { id: guarantor.member_id },
                transaction,
            });
            const allSubDoc = await this.submittedDocument.findAll({
                include: [
                    {
                        model: Document,
                        as: 'document',
                        attributes: ['id', 'name'],
                    },
                ],
                where: { accounts_id: accJson.id },
                transaction,
            });

            accJson.docNames = []; // Initialize accJson.docNames as an empty array

            for (const doc of allSubDoc) {
                const propertyName = doc.document.name.replace(/\s+/g, '_'); // Replace spaces with underscores
                accJson[propertyName] = doc.Description; // Dynamically create properties with modified names
                // accJson.docNames.push(propertyName); // Push modified document names into accJson.docNames array
            }
            accountsJson.push(accJson);
        }

        return accountsJson;
    }
}
