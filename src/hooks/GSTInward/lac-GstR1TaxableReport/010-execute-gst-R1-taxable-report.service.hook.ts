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
export class ExecuteGstR1ReportLac extends BaseHook {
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
                    a.PAndLGroup,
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
                    GROUP BY a.PAndLGroup
            `;
            const sumSalesSql = `
                SELECT 
                    a.PAndLGroup,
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

            const gstInvoice = `
                SELECT 
                    status,
                    MIN(CAST(invoice_no AS UNSIGNED)) AS first_invoice,  -- यहाँ भी CAST करें
                    MAX(CAST(invoice_no AS UNSIGNED)) AS last_invoice,
                    COUNT(invoice_no) AS number_of_invoices
                FROM 
                    transaction_gst_inward
                WHERE
                    status = 'Sale'
                    AND transaction_created_at BETWEEN :from_date AND :to_date  
            `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
                replacements: { from_date, to_date },
            });

            const sumSalesData = await this.sequelize.query(sumSalesSql, {
                type: QueryTypes.SELECT,
                replacements: { from_date, to_date },
            });
            const invoice = await this.sequelize.query(gstInvoice, {
                type: QueryTypes.SELECT,
                replacements: { from_date, to_date },
            });

            return {
                count: data.length,
                rows: data,
                invoiceData: invoice[0],
                SalesRows: sumSalesData[0],
            };
            // throw new Error('data');
        } catch (error) {
            console.error('Error executing hook', error);
            throw error;
        }
    }
}
