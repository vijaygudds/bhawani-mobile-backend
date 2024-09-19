import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { Op, QueryTypes, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import Account from 'src/models/Account';
import { GSTInward } from 'src/models/GSTInward';

@Injectable()
export class ExecuteGst3BReportLac extends BaseHook {
    priority = 1;
    constructor(
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(GSTInward)
        private gstInwardTransaction: typeof GSTInward,
        private sequelize: Sequelize,
    ) {
        super();
    }
    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('data for allow execute', previousData);
        try {
            const from_date = previousData.fetchOptions['from_date'];
            const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
            // SQL query to fetch required data
            const sql = `
                SELECT 
                    g.status,
                    g.tax_rate,
                    SUM(CASE WHEN g.created_at BETWEEN :from_date AND :to_date THEN g.cgst ELSE 0 END) as cgst,
                    SUM(CASE WHEN g.created_at BETWEEN :from_date AND :to_date THEN g.sgst ELSE 0 END) as sgst,
                    SUM(CASE WHEN g.created_at BETWEEN :from_date AND :to_date THEN g.igst ELSE 0 END) as igst
                FROM 
                    transaction_gst_inward AS g
                    LEFT JOIN transaction_row AS tr ON tr.id = g.transaction_row_id
                   -- LEFT JOIN balance_sheet AS b ON tr.balance_sheet_id = b.id
                WHERE
                    g.status = 'Purchase'
                GROUP BY 
                    g.status, g.tax_rate
            `;
            const sqlExemptedSupply = `
                SELECT 
                    SUM(tr.amountCr) AS exempted_supplyCr,
                    SUM(tr.amountDr) AS exempted_supplyDr
                FROM 
                    transaction_row AS tr
                    JOIN accounts a on tr.account_id = a.id
                    JOIN balance_sheet bs ON tr.balance_sheet_id = bs.id
                WHERE 
                    tr.created_at BETWEEN :from_date AND :to_date
                    AND a.PAndLGroup IN ('Pre Interest Received On Loan',
                    'Penal Interest Received On Loan',
                    'BANK INTEREST RECEIVED','MISCELLANEOUS income',
                    'Interest Received on CC','Interest Received On Loan',
                    'PRE MATURE INTEREST RECEIVED','TIME OVER INTEREST RECEIVED',
                    'GRATUITY INTEREST RECEIVED','INTEREST RECEIVED ON INCOME TAX REFUND')
                    AND bs.is_pandl = 1
            `;
            const sqlSalesSql = `
                SELECT 
                    SUM(tr.amountCr) AS salesCr,
                    SUM(tr.amountDr) AS salesDr
                FROM 
                    transaction_row AS tr
                    JOIN accounts a on tr.account_id = a.id
                    JOIN balance_sheet bs ON tr.balance_sheet_id = bs.id
                WHERE 
                    tr.created_at BETWEEN :from_date AND :to_date
                    AND a.PAndLGroup IN ('CHEQUE RETURN CHARGE RECEIVED',
                    'FILE CANCEL CHARGE',
                    'GODOWN CHARGE RECEIVED',
                    'INSURANCE PROCESSING FEES','LEGAL EXPENSES RECEIVED','NACH CHARGE RECEIVED',
                    'OTHER CHARGES RECEIVED','NOC HANDLING CHARGES','STATIONERY CHARGE RECEIVED','VISIT CHARGES')
                    AND bs.is_pandl = 1
            `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
                replacements: { from_date, to_date },
            });

            const sumData = await this.sequelize.query(sqlExemptedSupply, {
                type: QueryTypes.SELECT,
                replacements: { from_date, to_date },
            });
            const sumSalesData = await this.sequelize.query(sqlSalesSql, {
                type: QueryTypes.SELECT,
                replacements: { from_date, to_date },
            });

            return {
                count: data.length,
                rows: data,
                sumRows: sumData[0],
                sumSalesRows: sumSalesData[0],
            };
            // throw new Error('data');
        } catch (error) {
            console.error('Error executing hook', error);
            throw error;
        }
    }
}
