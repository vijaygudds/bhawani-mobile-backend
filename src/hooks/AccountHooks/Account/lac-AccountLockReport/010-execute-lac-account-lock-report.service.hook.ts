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

        // Cache configuration data to avoid repeated DB calls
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
            } else if (typeof productType === 'string') {
                filedType = [productType];
            }
        } else {
            if (account_type === 'Deposit' && productType === 'All') {
                filedType = ['Recurring', 'DDS', 'FD', 'MIS', 'Saving', 'SM'];
            } else if (typeof productType === 'string') {
                filedType = [productType];
            }
        }

        // Build WHERE conditions and parameters in the correct order
        const conditions = [];
        const params = [];

        // First, add the to_date parameter for the xLog query
        params.push(to_date);

        if (lock_type !== 'All') {
            conditions.push(`a.locking_type = ?`);
            params.push(lock_type);
        }

        if (filedType && filedType.length > 0) {
            conditions.push(
                `a.account_type IN (${filedType.map(() => '?').join(',')})`,
            );
            params.push(...filedType);
        }

        const accountConditions =
            conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

        // Optimized query with better indexing strategy
        const sql = `
    WITH latest_logs AS (
        SELECT DISTINCT
            l.pk_id,
            FIRST_VALUE(l.created_at) OVER (
                PARTITION BY l.pk_id 
                ORDER BY l.created_at DESC
            ) as created_at,
            FIRST_VALUE(l.name) OVER (
                PARTITION BY l.pk_id 
                ORDER BY l.created_at DESC
            ) as name
        FROM xLog l
        WHERE l.model_class IN ('Account', 'Model_Account','SavingAccount','DDSAccount','LoanAccount','RDAccount','SMAccount','FDAccount','MISAccount')
          AND l.created_at <= ?
          AND (
              JSON_EXTRACT(l.name, '$.LockingStatus.to') = true 
              OR JSON_EXTRACT(l.name, '$.LockingReason') = 'InOperative'
          )
    )
    SELECT
        a.id,
        a.AccountNumber,
        COALESCE(CONCAT(m.name, ' [', m.member_no, ']'), 'No Member') AS member_name,
        a.created_at,
        a.locking_type,
        a.lock_status_changed_reason,
        ll.created_at as lock_changed_at,
        ll.name as log_changes
    FROM accounts a
    LEFT JOIN members m ON m.id = a.member_id
    INNER JOIN latest_logs ll ON ll.pk_id = a.id
    WHERE a.LockingStatus = true 
      AND a.ActiveStatus = true
      AND a.DefaultAC = 0
      ${accountConditions}
    ORDER BY ll.created_at DESC, a.AccountNumber
    LIMIT 5000`;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
            replacements: params,
        });

        return {
            count: data.length,
            rows: data,
        };
    }
}
