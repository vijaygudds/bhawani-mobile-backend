import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../../qnatk/src';
import { Sequelize } from 'sequelize-typescript';
import { UserDTO } from '../../../../dto/user-token.dto';
import { QueryTypes, Transaction } from 'sequelize';
import Account from 'src/models/Account';
import { InjectModel } from '@nestjs/sequelize';
import { Member } from 'src/models/Member';
import Agent from 'src/models/Agent';
import { MyDate } from 'src/helper/my-date';
import { BhawaniConfig } from 'src/models/BhawaniConfig';

@Injectable()
export class LACAccountLockReport extends BaseHook {
    constructor(
        private sequelize: Sequelize,
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
    ) {
        super();
    }

    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('previousData', previousData.fetchOptions);

        const lock_type = previousData.fetchOptions['lock_type'];
        const to_date =
            new MyDate(previousData.fetchOptions['to_date']).toString() +
            ' 23:59:59';
        const account_type = previousData.fetchOptions['account_type'];
        let productType = previousData.fetchOptions['product'];
        const agent_id = previousData.fetchOptions['agent_id'];

        // Retrieve loan account types from the configuration
        const loanAccountTypes = await this.configModel.findAll({
            attributes: ['config_value'],
            where: { config_key: 'ACCOUNT_TYPE' },
        });

        let filedType = [];
        if (account_type === 'Loan') {
            if (productType === 'All') {
                filedType = loanAccountTypes.flatMap((config) => {
                    if (Array.isArray(config.config_value)) {
                        return config.config_value.map(
                            (item: { value: string }) => item.value,
                        );
                    } else {
                        console.error(
                            'config_value is not an array:',
                            config.config_value,
                        );
                        return [];
                    }
                });
                console.log('All', filedType);
            } else if (typeof productType === 'string') {
                filedType = [productType];
                console.log('string', filedType);
            }
        } else {
            if (account_type === 'Deposit' && productType === 'All') {
                console.log('Deposit', productType);
                filedType = [
                    'Recurring',
                    'DDS',
                    'FD',
                    'MIS',
                    'SavingAndCurrent',
                ];
            } else if (typeof productType === 'string') {
                filedType = [productType];
            }
        }

        console.log('filedType', filedType);
        console.log('productType', productType);

        const conditions = [];

        if (lock_type !== 'All') {
            conditions.push(`a.locking_type = '${lock_type}'`);
        }
        if (filedType && filedType.length > 0) {
            console.log('filedType', filedType);
            conditions.push(`a.account_type IN ('${filedType.join("','")}')`);
        }

        const accountConditions =
            conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

        const sql = `
    SELECT
        a.id,
        a.AccountNumber,
        COALESCE(CONCAT(m.name, ' [', m.member_no, ']'), 'No Member') AS member_name,
        a.created_at,
        a.locking_type,
        a.lock_status_changed_reason,
        latest_log.created_at as lock_changed_at,
        latest_log.name as log_changes
    FROM
        accounts AS a
    LEFT JOIN members m ON m.id = a.member_id
    INNER JOIN (
        -- Subquery to get the latest log entry for each account
        SELECT 
            log1.pk_id,
            log1.created_at,
            log1.name,
            log1.id as log_id
        FROM xLog log1
        INNER JOIN (
            -- Get the maximum created_at for each pk_id
            SELECT 
                pk_id, 
                MAX(created_at) as max_created_at
            FROM xLog 
            WHERE model_class IN ('Account', 'Model_Account')
              AND JSON_EXTRACT(name, '$.LockingStatus.to') = true
              AND created_at <= '${to_date}'
            GROUP BY pk_id
        ) log2 ON log1.pk_id = log2.pk_id 
               AND log1.created_at = log2.max_created_at
        WHERE log1.model_class IN ('Account', 'Model_Account')
          AND JSON_EXTRACT(log1.name, '$.LockingStatus.to') = true
          AND log1.created_at <= '${to_date}'
    ) latest_log ON latest_log.pk_id = a.id
    WHERE
        a.LockingStatus = true
        ${accountConditions}
        AND a.DefaultAC = 0
    ORDER BY 
        latest_log.created_at DESC, a.AccountNumber
`;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });

        return {
            count: data.length,
            rows: data,
        };
    }
}
