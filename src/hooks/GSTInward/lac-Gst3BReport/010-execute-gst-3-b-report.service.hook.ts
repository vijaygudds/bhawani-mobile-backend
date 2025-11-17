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
import { MyDate } from 'src/helper/my-date';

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

            const monthStartingDate = new MyDate(
                previousData.fetchOptions['from_date'],
            )
                .firstDateOfMonth()
                .toString();
            const monthEndDate =
                new MyDate(previousData.fetchOptions['to_date'])
                    .lastDateOfMonth()
                    .toString() + ' 23:59:59';
            // SQL query to fetch required data
            const sql = `
                SELECT 
                    g.status,
                    g.tax_rate,
                    SUM(CASE WHEN g.allow_date BETWEEN :monthStartingDate AND :monthEndDate THEN g.taxable_amount ELSE 0 END) as taxable_amount,
                    SUM(CASE WHEN g.allow_date BETWEEN :monthStartingDate AND :monthEndDate THEN g.igst ELSE 0 END) AS integrated_tax,
                    SUM(CASE WHEN g.allow_date BETWEEN :monthStartingDate AND :monthEndDate THEN g.cgst ELSE 0 END) AS central_tax,
                    SUM(CASE WHEN g.allow_date BETWEEN :monthStartingDate AND :monthEndDate THEN g.sgst ELSE 0 END) AS state_tax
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
                    tr.created_at BETWEEN :monthStartingDate AND :monthEndDate
                    AND a.PAndLGroup IN ('Pre Interest Received On Loan',
                    'Penal Interest Received On Loan',
                    'MISCELLANEOUS income','Time Over Interest On Loan',
                    'Interest Received on CC','Interest Received On Loan',
                    'PRE MATURE INTEREST RECEIVED','TIME OVER INTEREST RECEIVED',
                    'GRATUITY INTEREST RECEIVED','INTEREST RECEIVED ON INCOME TAX REFUND')
                    AND bs.is_pandl = 1
            `;
            /* 'BANK INTEREST RECEIVED', remove kiya hai  */
            const sqlSalesSql = `
                SELECT 
                    SUM(tr.amountCr) AS salesCr,
                    SUM(tr.amountDr) AS salesDr
                FROM 
                    transaction_row AS tr
                    JOIN accounts a on tr.account_id = a.id
                    JOIN balance_sheet bs ON tr.balance_sheet_id = bs.id
                WHERE 
                    tr.created_at BETWEEN :monthStartingDate AND :monthEndDate
                    AND a.PAndLGroup IN ('CHEQUE RETURN CHARGE RECEIVED',
                    'FILE CANCEL CHARGE',
                    'GODOWN CHARGE RECEIVED',
                    'INSURANCE PROCESSING FEES','LEGAL EXPENSES RECEIVED','NACH CHARGE RECEIVED',
                    'OTHER CHARGES RECEIVED','NOC HANDLING CHARGES','STATIONERY CHARGE RECEIVED','VISIT CHARGES')
                    AND bs.is_pandl = 1
            `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
                replacements: { monthStartingDate, monthEndDate },
            });

            const sumData = await this.sequelize.query(sqlExemptedSupply, {
                type: QueryTypes.SELECT,
                replacements: { monthStartingDate, monthEndDate },
            });
            const sumSalesData = await this.sequelize.query(sqlSalesSql, {
                type: QueryTypes.SELECT,
                replacements: { monthStartingDate, monthEndDate },
            });

            const sumSql = `
                    SELECT 
                        SUM(COALESCE(CAST(taxable_amount AS DECIMAL(15,2)), 0)) AS total_taxable_amount,
                        SUM(COALESCE(CAST(integrated_tax AS DECIMAL(15,2)), 0)) AS total_integrated_tax,
                        SUM(COALESCE(CAST(central_tax AS DECIMAL(15,2)), 0)) AS total_central_tax,
                        SUM(COALESCE(CAST(state_tax AS DECIMAL(15,2)), 0)) AS total_state_tax
                    FROM (
                        ${sql}
                    ) AS subquery;
                `;

            const rowTotal = await this.sequelize.query(sumSql, {
                type: QueryTypes.SELECT,
                replacements: { monthStartingDate, monthEndDate },
            });

            return {
                count: data.length,
                rows: data,
                sumRows: sumData[0],
                sumSalesRows: sumSalesData[0],
                rowTotals: rowTotal[0],
            };
            // throw new Error('data');
        } catch (error) {
            console.error('Error executing hook', error);
            throw error;
        }
    }
}
