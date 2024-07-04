import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';

@Injectable()
export class LACLoanEmiDueListReport extends BaseHook {
    constructor(
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        try {
            const account_type = previousData.fetchOptions['account_type'];
            const report_type = previousData.fetchOptions['report_type'];
            const account_id = previousData.fetchOptions['account_id'];
            const dealer_id = previousData.fetchOptions['dealer_id'];
            const to_date = previousData.user.workingDate + ' 23:59:59';

            const loanAccountTypes = await this.configModel.findAll({
                attributes: ['config_value'],
                where: { config_key: 'ACCOUNT_TYPE' },
            });

            console.log('loan type', account_type);

            let filedType = [];
            if (account_type === 'All') {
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
            } else if (typeof account_type === 'string') {
                filedType = [account_type];
                console.log('string', filedType);
            }
            const conditions = [];
            const filedTypeList = filedType
                .map((type) => `'${type}'`)
                .join(',');

            if (dealer_id) {
                conditions.push(`accounts.dealer_id = ${dealer_id}`);
            }
            if (account_id) {
                conditions.push(`accounts.id = ${account_id}`);
            }
            if (filedType && filedType.length > 0) {
                conditions.push(`accounts.account_type IN (${filedTypeList})`);
            }
            // Always add this condition to filter accounts
            const bikeAndLegalCondition =
                '(accounts.is_bike_returned = true OR accounts.bike_surrendered = false) AND accounts.is_given_for_legal_process = false';

            // Add the condition to the conditions array
            conditions.push(bikeAndLegalCondition);
            // Add conditions based on report_type
            switch (report_type) {
                case 'null':
                    conditions.push(`
                        (
                            (SELECT COUNT(*) FROM premiums WHERE account_id = accounts.id AND PaidOn IS NULL) > 0
                            OR (SELECT SUM(amountDr) - SUM(amountCr) FROM transaction_row WHERE account_id = accounts.id AND transaction_type_id IN (SELECT id FROM transaction_types WHERE name = 'PenaltyAccountAmountDeposit')) > 0
                            OR (SELECT SUM(amountDr) - SUM(amountCr) FROM transaction_row WHERE account_id = accounts.id AND transaction_type NOT IN ('PenaltyAmountReceived', 'Visit Charge', 'LEGAL NOTICE CHARGE RECEIVED', 'CHEQUE RETURN CHARGES RECEIVED', 'VECHICLE GODOWN RENT RECEIVED', 'LEGAL EXPENSES RECEIVED', 'LEGAL NOTICE SENT FOR BIKE AUCTION CHARGE RECEIVED', 'FINAL RECOVERY NOTICE CHARGE RECEIVED', 'CHEQUE RETURN NOTICE CHARGE RECEIVED', 'SOCIETY NOTICE CHARGE RECEIVED', 'INSURANCE PROCESSING FEES', 'NACH REGISTRATION FEES CHARGE RECEIVED', 'NACH TRANSACTION FILE CANCELING CHARGE RECEIVED', 'NOC HANDLING CHARGE', 'FILE CANCEL CHARGE RECEIVED', 'PRINTING & STATIONERY CHARGE RECEIVED', 'GST OTHER CHARGE RECEIVED')) > 0
                            OR (SELECT SUM(amountDr) - SUM(amountCr) FROM memorandum_transaction_row WHERE account_id = accounts.id) > 0
                            OR (SELECT MAX(DueDate) FROM premiums WHERE account_id = accounts.id) >= '${to_date}'
                        )
                    `);
                    break;
                case 'nodues':
                    conditions.push(`
                        (SELECT COUNT(*) FROM premiums WHERE account_id = accounts.id AND PaidOn IS NULL) = 0
                        AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = accounts.id) >= '${to_date}'
                    `);
                    break;
                // Add other cases as needed
            }

            // Build the query
            const sql = `
                SELECT 
                    accounts.*,
                    members.name AS member_name,
                    members.FatherName,
                    members.PhoneNos,
                    members.CurrentAddress,
                    members.landmark,
                    members.tehsil,
                    members.district,
                    members.city,
                    members.pin_code,
                    members.state,
                    (SELECT COUNT(*) FROM premiums WHERE account_id = accounts.id AND PaidOn IS NULL) AS due_premium_count,
                    (SELECT COUNT(*) FROM premiums WHERE account_id = accounts.id AND PaidOn IS NOT NULL) AS paid_premium_count,
                    (SELECT MAX(DueDate) FROM premiums WHERE account_id = accounts.id) AS last_premium,
                    (SELECT Amount FROM premiums WHERE account_id = accounts.id ORDER BY id DESC LIMIT 1) AS emi_amount,
                    -- Add more expressions as needed
                FROM 
                    accounts
                JOIN 
                    members ON accounts.member_id = members.id
                WHERE 
                    accounts.DefaultAC = false
                    ${
                        conditions.length > 0
                            ? 'AND ' + conditions.join(' AND ')
                            : ''
                    }
            `;

            // Execute the query
            console.log('Generated SQL:', sql);

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
            });

            return {
                count: data.length,
                rows: data,
            };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
