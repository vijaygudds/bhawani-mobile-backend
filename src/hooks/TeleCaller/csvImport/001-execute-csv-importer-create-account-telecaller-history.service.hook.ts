import { Injectable } from '@nestjs/common';
import Account from 'src/models/Account';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Op, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import TeleCaller from 'src/models/TeleCaller';
import { InjectModel } from '@nestjs/sequelize';
import TeleCallerAccountHistory from 'src/models/TeleCallerAccountHistory';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import Premium from 'src/models/Premium';

@Injectable()
export class ExecuteCSVImporterCreateHistoryForAccountAndTeleCaller extends BaseHook {
    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(TeleCallerAccountHistory)
        private teleCallerAccountHistoryModel: typeof TeleCallerAccountHistory,
        @InjectModel(TeleCaller)
        private teleCallerModel: typeof TeleCaller,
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
        console.log(
            'Telecaller previous data:',
            JSON.stringify(previousData.data),
        );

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

        console.log('Telecaller account numbers:', accountNumbers);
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

        const telecallerNames = await this.accountModel
            .findAll({
                where: {
                    id: accountIds,
                    ActiveStatus: true,
                    telecaller_id: {
                        [Op.ne]: 0,
                    },
                },
                attributes: ['telecaller_id', 'AccountNumber'],
                include: [
                    {
                        model: TeleCaller,
                        as: 'teleCaller',
                        attributes: ['name'],
                    },
                ],
                transaction,
            })
            .then((accounts) =>
                accounts.map(
                    (account) =>
                        account.teleCaller.name + '= ' + account.AccountNumber,
                ),
            );
        console.log('telecallerNames', telecallerNames);
        // Throw a ValidationException with the message containing the association
        if (telecallerNames.length > 0) {
            throw new ValidationException({
                file: [
                    `Accounts already associated with telecallers: ${telecallerNames.join(
                        ', ',
                    )}`,
                ],
            });
        }
        // throw new Error('test');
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
            const teleCallerAccountHistoryData = {
                telecaller_id: previousData.data.id,
                account_id: accountId,
                from_date: previousData.user.workingDate.toString(),
                emi: dueEmi,
            };

            try {
                await this.teleCallerAccountHistoryModel.create(
                    teleCallerAccountHistoryData,
                    { transaction },
                );
                await this.accountModel.update(
                    { telecaller_id: previousData.data.id },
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
                    'Error inserting TeleCallerAccountHistory record:',
                    error,
                );
                throw new ValidationException({
                    file: [
                        'Failed to insert record into TeleCallerAccountHistory.',
                    ],
                });
            }
        }

        return previousData;
    }
}
