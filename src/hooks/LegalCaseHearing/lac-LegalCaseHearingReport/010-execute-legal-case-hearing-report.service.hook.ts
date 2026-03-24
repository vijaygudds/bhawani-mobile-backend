import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { Op, QueryTypes, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { LegalCaseHearing } from 'src/models/Legal/LegalCaseHearing';

@Injectable()
export class LACLegalCaseHearingReport extends BaseHook {
    constructor(
        @InjectModel(LegalCaseHearing)
        private hearingModel: typeof LegalCaseHearing,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('Leglacase hearing report', previousData.fetchOptions);
        try {
            const from_date = previousData.fetchOptions['from_date'];
            const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
            const case_type =
                previousData.fetchOptions['case_type']; /* this is array */
            const advocate = previousData.fetchOptions['advocate'];
            const case_on = previousData.fetchOptions['case_on'];
            const stage =
                previousData.fetchOptions['stage']; /* this is array */
            const account_id = previousData.fetchOptions['account_id'];
            const conditions: string[] = [];
            const replacements: Record<string, any> = {};

            if (from_date && to_date) {
                conditions.push(
                    `hearing.hearing_date BETWEEN :from_date AND :to_date`,
                );
                replacements.from_date = from_date;
                replacements.to_date = to_date;
            }

            if (advocate) {
                conditions.push(`alc.advocate LIKE :advocate`);
                replacements.advocate = `%${advocate}%`;
            }

            if (account_id) {
                conditions.push(`alc.account_id = :account_id`);
                replacements.account_id = account_id;
            }

            if (stage && Array.isArray(stage) && stage.length > 0) {
                conditions.push(`hearing.stage IN (:stage)`);
                replacements.stage = stage;
            }

            if (case_type && Array.isArray(case_type) && case_type.length > 0) {
                conditions.push(`alc.case_type IN (:case_type)`);
                replacements.case_type = case_type;
            }

            if (case_on && case_on !== 'Any') {
                conditions.push(`alc.case_on = :case_on`);
                replacements.case_on = case_on;
            }

            const whereClause =
                conditions.length > 0
                    ? `WHERE ${conditions.join(' AND ')}`
                    : '';

            const sql = `
                SELECT
                    hearing.id AS hearing_id,
                    hearing.hearing_date,
                    hearing.remarks,
                    (
                        SELECT h2.remarks
                        FROM account_legal_case_hearing h2
                        WHERE h2.legalcase_id = hearing.legalcase_id
                        AND h2.hearing_date < hearing.hearing_date
                        ORDER BY h2.hearing_date DESC
                        LIMIT 1
                    ) AS previous_remarks,
                    hearing.stage,
                    
                    alc.id AS case_id,
                    alc.name AS case_no,
                    alc.case_type,
                    alc.case_on,
                    alc.advocate,
                    alc.autorised_person,
                    alc.bccs_file_no,
                    
                    a.id AS account_id,
                    a.AccountNumber,
                    a.legal_filing_date,
                    
                    m.name AS member_name,
                    m.member_no,
                    
                    d.name AS dealer_name,
                    
                    info.court_name,
                    info.court_place,
                    
                    guarantor_member.name AS guarantor_name

                FROM account_legal_case_hearing AS hearing

                LEFT JOIN account_legal_case AS alc ON alc.id = hearing.legalcase_id
                LEFT JOIN accounts AS a ON a.id = alc.account_id
                LEFT JOIN members AS m ON m.id = a.member_id
                LEFT JOIN dealers AS d ON d.id = a.dealer_id
                LEFT JOIN account_legal_info AS info ON info.account_id = a.id
               -- LEFT JOIN account_guarantors AS guarantor ON guarantor.account_id = a.id
               -- LEFT JOIN members AS guarantor_member ON guarantor_member.id = guarantor.member_id
                
               LEFT JOIN account_guarantors AS guarantor ON guarantor.id = (
                    SELECT id FROM account_guarantors 
                    WHERE account_id = a.id 
                    ORDER BY id ASC 
                    LIMIT 1
                )
                LEFT JOIN members AS guarantor_member ON guarantor_member.id = guarantor.member_id

                ${whereClause}
                ORDER BY hearing.hearing_date DESC
            `;

            console.log('SQL Query:', sql);
            console.log('Replacements:', replacements);

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
                replacements,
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
