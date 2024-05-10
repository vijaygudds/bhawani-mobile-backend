import { Injectable } from '@nestjs/common';
import Account from 'src/models/Account';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Op, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import TeleCaller from 'src/models/TeleCaller';
import { InjectModel } from '@nestjs/sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import RoAccountAssociation from 'src/models/RoAccountAssociation';
import Ro from 'src/models/Ro';
import Premium from 'src/models/Premium';

@Injectable()
export class ExecuteCSVImporterCreateAssociationForAccountAndRo extends BaseHook {
    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(RoAccountAssociation)
        private roAccountAssociationModel: typeof RoAccountAssociation,
        @InjectModel(Ro)
        private roModel: typeof Ro,
        @InjectModel(Premium)
        private emiModel: typeof Premium,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<TeleCaller>,
        transaction: Transaction,
    ): Promise<any> {
        // console.log('Telecaller previous data:', previousData.data);
        // Telecaller previous data: {
        //     id: 33,
        //     account_id: null,
        //     from_date: '2024-04-03',
        //     final_to_date: '2024-04-03',
        //     accountArray: 'JHDVL5501,UDRVL6425,OGNVL2278,'
        //   }
        console.log('RO previous data:', JSON.stringify(previousData.data));

        // Ensure that previousData.data.accountArray is in the expected format
        if (typeof previousData.data.accountArray !== 'string') {
            console.error(
                'accountArray is not a string:',
                JSON.stringify(previousData.data.accountArray),
            );
            return previousData;
        }
        const accountNumbers: string[] =
            previousData.data.accountArray.split(',');

        console.log('Ro Assign account numbers:', accountNumbers);
        const accounts = await this.accountModel.findAll({
            where: {
                ActiveStatus: true,
                AccountNumber: accountNumbers,
            },
            attributes: ['id'],
            transaction,
        });
        const accountIds = accounts.map((account) => account.id);
        console.log('Account IDs:', accountIds);
        // const checkTeleCallerExistAccount = await this.accountModel.findAll({
        //     where: {
        //         id: accountIds,
        //         ActiveStatus: true,
        //         telecaller_id: {
        //             [Op.ne]: null,
        //         },
        //     },
        //     attributes: ['id', 'AccountNumber', 'telecaller_id'],
        //     transaction,
        // });
        // console.log(
        //     'TeleCaller Exist In  account:',
        //     checkTeleCallerExistAccount,
        // );
        // console.log(
        //     'TeleCaller Exist In account:',
        //     checkTeleCallerExistAccount.length,
        // );

        // // Fetch telecaller names associated with the accounts
        // const telecallerIds = checkTeleCallerExistAccount.map(
        //     (account) => account.telecaller_id,
        // );
        const roNames = await this.accountModel
            .findAll({
                where: {
                    id: accountIds,
                    ActiveStatus: true,
                    mo_id: {
                        [Op.ne]: null,
                    },
                },
                attributes: ['mo_id', 'AccountNumber'],
                include: [
                    {
                        model: Ro,
                        as: 'ro',
                        attributes: ['name'],
                    },
                ],
                transaction,
            })
            .then((accounts) =>
                accounts.map(
                    (account) => account.ro.name + '= ' + account.AccountNumber,
                ),
            );
        console.log('RO Names', roNames);
        // Throw a ValidationException with the message containing the association
        if (roNames.length > 0) {
            throw new ValidationException({
                file: [
                    `Accounts already associated with Ro: ${roNames.join(
                        ', ',
                    )}`,
                ],
            });
        }
        for (const accountId of accountIds) {
            const dueEmi = await this.emiModel.count({
                where: {
                    account_id: accountId,
                    PaidOn: null,
                    DueDate: {
                        [Op.lt]: previousData.user.workingDate.toString(),
                    },
                },
                transaction,
            });
            const lastEMI = await this.emiModel.findOne({
                where: {
                    account_id: accountId,
                },
                order: [['id', 'DESC']], // Order by createdAt column in descending order
                limit: 1, // Limit the result to 1 record
                transaction,
            });
            let type = '';
            if (
                dueEmi > 0 &&
                dueEmi <= 2 &&
                lastEMI.DueDate >= previousData.user.workingDate.toString()
            ) {
                type = 'DUE';
            } else if (
                dueEmi > 2 &&
                dueEmi <= 4 &&
                lastEMI.DueDate >= previousData.user.workingDate.toString()
            ) {
                type = 'HARD';
            } else if (
                dueEmi >= 5 &&
                lastEMI.DueDate >= previousData.user.workingDate.toString()
            ) {
                type = 'NPA';
            } else if (
                lastEMI.DueDate < previousData.user.workingDate.toString()
            ) {
                type = 'Time Over';
            }
            console.log('type', type);
            // throw new Error('Invalid' + type);
            const roAccountAssociateData = {
                mo_id: previousData.data.id,
                account_id: accountId,
                from_date: previousData.user.workingDate.toString(),
                type: type,
            };

            try {
                await this.roAccountAssociationModel.create(
                    roAccountAssociateData,
                    { transaction },
                );
                await this.accountModel.update(
                    { mo_id: previousData.data.id },
                    {
                        where: {
                            ActiveStatus: true,
                            id: accountId,
                        },
                        transaction,
                    },
                );
            } catch (error) {
                console.error(
                    'Error inserting RoAccountAssociation record:',
                    error,
                );
                throw new ValidationException({
                    file: [
                        'Failed to insert record into RoAccountAssociation.',
                    ],
                });
            }
        }

        return previousData;
    }
}
