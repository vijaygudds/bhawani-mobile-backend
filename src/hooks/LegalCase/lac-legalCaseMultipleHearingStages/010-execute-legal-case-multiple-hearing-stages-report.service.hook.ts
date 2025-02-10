import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { Op, QueryTypes, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { LegalCaseHearing } from 'src/models/Legal/LegalCaseHearing';

@Injectable()
export class LACLegalCaseMultipleHearingStagesReport extends BaseHook {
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
        try {
            const fromDate = previousData.fetchOptions['from_date'];
            const toDate = previousData.fetchOptions['to_date'];
            const court = previousData.fetchOptions['court'];
            const advocate = previousData.fetchOptions['advocate'];
            const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
            const account_id = previousData.fetchOptions['account_id'];
            const autorised_person =
                previousData.fetchOptions['autorised_person'];
            // console.log('filter values:', previousData.fetchOptions);
            const conditions: string[] = [];
            const replacements: Record<string, string> = {};

            if (court) {
                conditions.push('legal_case.court LIKE :court');
                replacements.court = `%${court}%`;
            }
            if (advocate) {
                conditions.push('legal_case.advocate LIKE :advocate');
                replacements.advocate = `%${advocate}%`;
            }
            if (autorised_person) {
                conditions.push(
                    'legal_case.autorised_person LIKE :autorised_person',
                );
                replacements.autorised_person = `%${autorised_person}%`;
            }
            if (ActiveStatus) {
                conditions.push(`a.ActiveStatus = ${ActiveStatus}`);
                // replacements.ActiveStatus = ActiveStatus;
            }
            if (account_id) {
                conditions.push(`legal_case.account_id = ${account_id}`);
                // replacements.ActiveStatus = ActiveStatus;
            }
            // Add fromDate and toDate to replacements
            replacements.fromDate = fromDate;
            replacements.toDate = toDate;

            // Fetch hearing count for each legal case dynamically
            const hearingCountQuery = `
                SELECT legalcase_id, COUNT(*) AS hearing_count
                FROM account_legal_case_hearing
               -- WHERE hearing_date BETWEEN ? AND ?
                GROUP BY legalcase_id;
            `;

            const hearingCountResult = await this.sequelize.query<{
                legalcase_id: number;
                hearing_count: number;
            }>(hearingCountQuery, {
                type: QueryTypes.SELECT,
                replacements: [fromDate, toDate], // Pass values as an array
            });
            // const hearingCountResult = await this.sequelize.query<{
            //     legalcase_id: number;
            //     hearing_count: number;
            // }>(hearingCountQuery, {
            //     type: QueryTypes.SELECT,
            // });

            const hearingCountMap = hearingCountResult.reduce(
                (acc, item) => {
                    acc[item.legalcase_id] = item.hearing_count;
                    return acc;
                },
                {} as Record<number, number>,
            );

            // Filter out legal cases with no hearings
            const filteredLegalCases = Object.keys(hearingCountMap).filter(
                (legalCaseId) => hearingCountMap[legalCaseId] > 0,
            );

            if (filteredLegalCases.length === 0) {
                return { count: 0, rows: [] }; // No cases with hearings
            }

            // Determine the maximum number of hearings across all cases
            const maxHearings = Math.max(...Object.values(hearingCountMap));

            // Dynamically generate hearing stage columns based on the maximum hearing count
            const hearingColumns = Array.from(
                { length: maxHearings },
                (_, i) => {
                    const rank = i + 1;
                    return `
                    MAX(CASE WHEN RankedHearings.rank = ${rank} THEN RankedHearings.stage END) AS stage_${rank},
                    MAX(CASE WHEN RankedHearings.rank = ${rank} THEN RankedHearings.hearing_date END) AS hearing_date_${rank},
                    MAX(CASE WHEN RankedHearings.rank = ${rank} THEN RankedHearings.remarks END) AS remarks_${rank}
                `;
                },
            ).join(',');

            const sql = `
                WITH RankedHearings AS (
                    SELECT 
                        h1.legalcase_id,
                        h1.hearing_date,
                        h1.stage,
                        h1.remarks,
                        ROW_NUMBER() OVER (
                            PARTITION BY h1.legalcase_id
                            ORDER BY h1.hearing_date
                        ) AS \`rank\`
                    FROM 
                        account_legal_case_hearing h1
                     --   WHERE  h1.hearing_date BETWEEN :fromDate AND :toDate
                        
                )
                SELECT 
                   -- legal_case.id AS legal_case_id,
                   -- a.id AS account_id,
                   a.AccountNumber,
                   a.legal_filing_date,
                   legal_case.name as case_no,
                   legal_case.court,
                    CONCAT(m.name, ' [ ', m.FatherName, ' ] - ', m.member_no) AS member,
                    legal_case.autorised_person,
                    legal_case.advocate,
                    ${hearingColumns} -- dynamically generated columns
                FROM 
                    account_legal_case legal_case
                LEFT JOIN 
                    accounts a ON legal_case.account_id = a.id
                JOIN 
                    members m ON a.member_id = m.id
                LEFT JOIN 
                    RankedHearings ON legal_case.id = RankedHearings.legalcase_id
                ${
                    conditions.length > 0
                        ? `WHERE ${conditions.join(
                              ' AND ',
                          )} AND legal_case.id IN (${filteredLegalCases.join(
                              ',',
                          )})`
                        : `WHERE legal_case.id IN (${filteredLegalCases.join(
                              ',',
                          )})`
                }
                GROUP BY 
                    legal_case.id, a.id, a.AccountNumber, m.name, legal_case.autorised_person;
            `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
                replacements: replacements,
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
