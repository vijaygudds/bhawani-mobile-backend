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
import { defaultSchemeAccounts } from 'src/dto/default-scheme-accounts';
import Branch from 'src/models/Branch';
import Scheme from 'src/models/Scheme';

@Injectable()
export class BeforeDeleteSchemeDeleteAutoCreatedAccountsWithScheme extends BaseHook {
    priority = 1;
    AccountArray = defaultSchemeAccounts;
    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(Branch)
        private branchModel: typeof Branch,
        @InjectModel(Scheme)
        private schemeModel: typeof Branch,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        try {
            const schemeToDelete = previousData.data;
            const type = this.getLoanSchemeType(schemeToDelete); // Assuming the scheme has a 'type' field
            console.log('schemeToDelete', schemeToDelete);
            console.log('schemeToDelete type', type);
            // Mapping scheme types to AccountArray keys
            const schemeTypeToArrayKey = {
                Recurring: 'RDSchemeDefaultAccounts',
                DDS: 'DDSSchemeDefaultAccounts',
                Saving: 'SavingSchemeDefaultAccounts',
                Current: 'CurrentSchemeDefaultAccounts',
                Loan: 'LoanSchemeDefaultAccount',
                FD: 'FDSchemeDefaultAccounts',
                MIS: 'MISSchemeDefaultAccounts',
            };

            const arrayKey = schemeTypeToArrayKey[type];
            // if (!arrayKey) {
            //     console.log(
            //         `No default accounts found for scheme type: ${schemeType}`,
            //     );
            //     return previousData;
            // }
            console.log('array key', arrayKey);

            const defaultAccounts = this.AccountArray[arrayKey] || [];

            console.log('schemeToDelete', schemeToDelete);
            console.log('defaultAccounts', defaultAccounts);
            // throw new Error(`Scheme type ${schemeTypeToArrayKey[type]}`);
            const branches = await this.branchModel.findAll({ transaction });

            for (const branch of branches) {
                const branchCode = branch.Code;

                for (const defaultAccount of defaultAccounts) {
                    const accountScheme = await this.schemeModel.findOne({
                        where: { name: defaultAccount.under_scheme },
                        transaction,
                    });

                    if (accountScheme) {
                        const accountNumber = `${branchCode} ${defaultAccount.intermediate_text} ${schemeToDelete.name}`;
                        console.log('accountScheme.id===>', accountScheme.id);
                        console.log('accountNumber===>', accountNumber);
                        // Delete the account
                        const account = await this.accountModel.findAll({
                            where: {
                                scheme_id: accountScheme.id,
                                AccountNumber: accountNumber,
                            },
                            transaction,
                        });
                        console.log(
                            'account schememvdffjl===>',
                            account.length,
                        );
                        await this.accountModel.destroy({
                            where: {
                                scheme_id: accountScheme.id,
                                AccountNumber: accountNumber,
                            },
                            transaction,
                        });
                    }
                }
            }

            // Delete all accounts directly associated with the scheme being deleted
            // await this.accountModel.destroy({
            //     where: {
            //         scheme_id: schemeToDelete.id,
            //     },
            //     transaction,
            // });

            return previousData;
        } catch (error) {
            throw error;
        }
    }
    getLoanSchemeType = (schemeToDelete: any) => {
        if (schemeToDelete.SchemeType === 'Loan') {
            console.log('schemeTYpe');
            return schemeToDelete.SchemeType; // Use SchemeType for loan schemes
        }
        console.log('TYpe');
        return schemeToDelete.type; // Use regular type for other schemes
    };
}
