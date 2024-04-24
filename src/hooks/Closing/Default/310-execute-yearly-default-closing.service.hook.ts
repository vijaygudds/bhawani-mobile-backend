import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../dto/user-token.dto';
import { ClosingYearlyDto } from '../closing-yearly.dto';
import Closing from '../../../models/Closing';
import { TransactionService } from '../../../transaction/transaction.service';
import {
    DEPRECIATION_ON_FIXED_ASSETS,
    TRA_DEPRECIATION_AMOUNT_CALCULATED,
} from '../../../dto/constants';
import { HookNames } from 'src/dto/Hooks';

@Hook(HookNames.BRANCH_DEFAULT_YEARLY_CLOSING)
@Injectable()
export class YearlySBCAInterestPosting extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private transactionService: TransactionService,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, ClosingYearlyDto, UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        const onDate = previousData.data.closing_date;
        const branch_id = previousData.data.branch_id;
        const transactionTypeId =
            await this.transactionService.getTransactionTypeId(
                TRA_DEPRECIATION_AMOUNT_CALCULATED,
            );

        const sql = `
            SET @on_date = '${onDate}';
            SET @branch_id = ${branch_id};
            
            -- Step 1: Create Temporary Table for Default Account Depreciations
            -- DROP TABLE IF EXISTS TempDefaultAccountDepreciations;
            
            -- Step 2: Populate the table with data
            INSERT INTO TempDefaultAccountDepreciations (
                on_date,
                transaction_type_id,
                branch_id,
                branch_code,
                cr_account_id,
                cr_AccountNumber,
                cr_scheme_id,
                cr_scheme_name,
                cr_scheme_type,
                cr_scheme_sub_type,
                cr_balance_sheet_id,
                dr_account_id,
                dr_AccountNumber,
                dr_scheme_id,
                dr_scheme_name,
                dr_scheme_type,
                dr_scheme_sub_type,
                dr_balance_sheet_id,
                cr_created_at,
                OpeningBalanceCr,
                OpeningBalanceDr,
                CurrentBalanceDr,
                CurrentBalanceCr,
                CBCr_Before_Sep,
                CBDr_Before_Sep,
                CBCr_After_Sep,
                CBDr_After_Sep,
                ClosingBalanceBefore_Sep,
                ClosingBalanceAfter_Sep,
                isDepriciable,
                DepriciationPercentAfterSep,
                DepriciationPercentBeforeSep,
                DepreciationAmount,
                DepBeforeSepAmount,
                DepAfterSepAmount,
                beforeSepNarration,
                afterSepNarration
            )
            SELECT
                '${onDate}' AS on_date,
                ${transactionTypeId} as transaction_type_id,
                a.branch_id,
                b.Code as branch_code,
                a.id AS cr_account_id,
                a.AccountNumber as cr_AccountNumber,
                a.scheme_id as cr_scheme_id,
                a.scheme_name as cr_scheme_name,
                a.scheme_type as cr_scheme_type,
                a.scheme_sub_type as cr_scheme_sub_type,
                a.scheme_json->>'$.balance_sheet_id' as cr_balance_sheet_id,
                da.id as dr_account_id,
                da.AccountNumber as dr_AccountNumber,
                da.scheme_id as dr_scheme_id,
                da.scheme_name as dr_scheme_name,
                da.scheme_type as dr_scheme_type,
                da.scheme_sub_type as dr_scheme_sub_type,
                da.scheme_json->>'$.balance_sheet_id' as dr_balance_sheet_id,
                a.created_at as cr_created_at,
                IFNULL(a.OpeningBalanceCr,0),
                IFNULL(a.OpeningBalanceDr,0),
                IFNULL(a.CurrentBalanceDr,0),
                IFNULL(a.CurrentBalanceCr,0),
                (
                    SELECT SUM(amountCr) 
                    FROM transaction_row 
                    WHERE 
                    created_at < CONCAT(YEAR(@on_date) - 1, '-09-30 23:59:59') 
                        AND account_id = a.id
                ) AS CBCr_Before_Sep,
                
                (
                    SELECT SUM(amountDr) 
                    FROM transaction_row 
                    WHERE 
                    created_at < CONCAT(YEAR(@on_date) - 1, '-09-30 23:59:59') 
                        AND account_id = a.id
                ) AS CBDr_Before_Sep,
                (
                    SELECT SUM(amountCr) 
                    FROM transaction_row 
                    WHERE
                    created_at >= CONCAT(YEAR(@on_date) - 1, '-10-01') 
                    AND 
                    created_at < @on_date 
                    AND 
                        account_id = a.id
                ) AS CBCr_After_Sep,
                (
                    SELECT SUM(amountDr) 
                    FROM transaction_row 
                    WHERE
                    created_at >= CONCAT(YEAR(@on_date) - 1, '-10-01') 
                    AND 
                    created_at < @on_date 
                    AND 
                        account_id = a.id
                ) AS CBDr_After_Sep,
                
                0 AS ClosingBalanceBefore_Sep,   
                0 AS ClosingBalanceAfter_Sep,   
                
                a.scheme_json->>'$.isDepriciable' as isDepriciable,
                CAST(a.scheme_json->>'$.DepriciationPercentAfterSep' AS DECIMAL(10,2)) as DepriciationPercentAfterSep,
                CAST(a.scheme_json->>'$.DepriciationPercentBeforeSep' AS DECIMAL(10,2)) as DepriciationPercentBeforeSep,
                CASE 
                    WHEN a.created_at > CONCAT(YEAR(@on_date) - 1, '-09-30 23:59:59') THEN (a.CurrentBalanceDr - a.CurrentBalanceCr) * CAST(a.scheme_json->>'$.DepriciationPercentAfterSep' AS DECIMAL(10,2)) / 100
                    ELSE (a.CurrentBalanceDr - a.CurrentBalanceCr) * CAST(a.scheme_json->>'$.DepriciationPercentBeforeSep' AS DECIMAL(10,2)) / 100 
                END AS DepreciationAmount,
                0 AS DepBeforeSepAmount,
                0 AS DepAfterSepAmount,
                NULL AS beforeSepNarration,
                NULL AS afterSepNarration
                

            FROM accounts a
            JOIN branches b ON a.branch_id = b.id
            LEFT JOIN accounts da ON da.AccountNumber = CONCAT(b.Code, ' ${DEPRECIATION_ON_FIXED_ASSETS}') AND da.branch_id = a.branch_id
            WHERE a.account_type = 'Default'
              AND a.ActiveStatus = TRUE
              AND a.branch_id = @branch_id
              AND a.created_at < @on_date
              AND a.scheme_json->'$.isDepriciable' = 1;

            -- Step 1 Update Depreciable Amount Before And After        
            UPDATE TempDefaultAccountDepreciations
            SET 
                ClosingBalanceBefore_Sep = (CBDr_Before_Sep - CBCr_Before_Sep),
                ClosingBalanceAfter_Sep = (CBDr_After_Sep - CBCr_After_Sep)
            WHERE on_date = '${onDate}';
            
            -- Step 2 Update Calculate Depreciable Amount Before And After        
            UPDATE TempDefaultAccountDepreciations
            SET 
                DepBeforeSepAmount = ROUND((COALESCE(ClosingBalanceBefore_Sep, 0) * COALESCE(DepriciationPercentBeforeSep, 0)) / 100),
                DepAfterSepAmount = ROUND((COALESCE(ClosingBalanceAfter_Sep, 0) * COALESCE(DepriciationPercentAfterSep, 0)) / 100)
            WHERE 
                on_date = '${onDate}';

            UPDATE TempDefaultAccountDepreciations
            SET beforeSepNarration = CONCAT('Depreciation Amount Calculated FULL Rate', ' ', (DepriciationPercentBeforeSep),' %')
            WHERE
            DepBeforeSepAmount > 0 AND 
                on_date = '${onDate}';    
            UPDATE TempDefaultAccountDepreciations
            SET afterSepNarration = CONCAT('Depreciation Amount Calculated Half Rate', ' ', (COALESCE(DepriciationPercentAfterSep, 0)),' %')
            WHERE
            DepAfterSepAmount > 0 AND 
                on_date = '${onDate}';    
`;

        await this.sequelize.query(sql, { transaction });
        // if (!previousData.modelInstance.dry_run) {
        await this.sequelize.query(
            `CALL ProcessDepreciationCalculationBeforeSep('${onDate}')`,
            { transaction },
        );
        await this.sequelize.query(
            `CALL ProcessDepreciationCalculationAfterSep('${onDate}')`,
            { transaction },
        );
        // }
        return previousData;
    }
}
