import { Injectable } from '@nestjs/common';
import { Member } from '../models/Member';
import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { ValidationException } from '../qnatk/src/Exceptions/ValidationException';
import { QueryTypes } from 'sequelize';

@Injectable()
export class MemberService {
    constructor(
        @InjectModel(Member) private memberModel: typeof Member,
        private sequelize: Sequelize,
    ) {}

    async addNewMember(member) {
        try {
            return await this.memberModel.create(member);
        } catch (err) {
            throw new ValidationException({
                general: [err.message],
            });
        }
    }

    async generateNextMemberNumber() {
        const last_member_no: number = await this.memberModel.max('member_no');
        if (last_member_no === null) return 1;

        return last_member_no + 1;
    }
    // async getEmiDueList() {
    //     try {
    //         const today = new Date();
    //         const threeDaysLater = new Date(today);
    //         threeDaysLater.setDate(today.getDate() + 3);

    //         // Format the dates to 'YYYY-MM-DD'
    //         const todayFormatted = today.toISOString().split('T')[0];
    //         const threeDaysLaterFormatted = threeDaysLater
    //             .toISOString()
    //             .split('T')[0];
    //         console.log('todayFormatted', todayFormatted);
    //         console.log('threeDaysLaterFormatted', threeDaysLaterFormatted);
    //         const duePremiums = await this.sequelize.query(
    //             `
    //             SELECT
    //                 p.account_id,
    //                 p.Amount,
    //                 p.DueDate,
    //                 a.AccountNumber,
    //                 (SELECT PhoneNos from members where members.id = a.member_id) as PhoneNos
    //             FROM premiums p
    //             JOIN accounts a ON p.account_id = a.id
    //             WHERE a.ActiveStatus = true
    //             AND a.is_given_for_legal_process = false
    //             AND p.DueDate BETWEEN :todayFormatted AND :threeDaysLaterFormatted

    //             AND p.PaidOn IS NULL

    //         `,
    //             {
    //                 replacements: { todayFormatted, threeDaysLaterFormatted },
    //                 type: QueryTypes.SELECT,
    //             },
    //         );
    //         return duePremiums;
    //     } catch (err) {
    //         throw new ValidationException({
    //             general: [err.message],
    //         });
    //     }
    // }
    async getEmiDueList() {
        try {
            const today = new Date();
            const oneDayLater = new Date(today);
            const threeDaysLater = new Date(today);

            oneDayLater.setDate(today.getDate() + 1);
            threeDaysLater.setDate(today.getDate() + 3);

            // Format the dates to 'YYYY-MM-DD'
            const oneDayLaterFormatted = oneDayLater
                .toISOString()
                .split('T')[0];
            const threeDaysLaterFormatted = threeDaysLater
                .toISOString()
                .split('T')[0];

            console.log('oneDayLaterFormatted', oneDayLaterFormatted);
            console.log('threeDaysLaterFormatted', threeDaysLaterFormatted);

            const duePremiums = await this.sequelize.query(
                `
            SELECT
                p.account_id,
                p.Amount,
                p.DueDate,
                a.AccountNumber,
                (SELECT PhoneNos from members where members.id = a.member_id) as PhoneNos
            FROM premiums p
            JOIN accounts a ON p.account_id = a.id
            WHERE a.ActiveStatus = true
            AND a.SchemeGroup = 'Loan'
            AND a.is_given_for_legal_process = false
            AND (p.DueDate = :oneDayLaterFormatted OR p.DueDate = :threeDaysLaterFormatted)
            AND p.PaidOn IS NULL
            `,
                {
                    replacements: {
                        oneDayLaterFormatted,
                        threeDaysLaterFormatted,
                    },
                    type: QueryTypes.SELECT,
                },
            );
            return duePremiums;
            // throw new Error('tgesrt');
        } catch (err) {
            throw new ValidationException({
                general: [err.message],
            });
        }
    }
    async getDepositEmiDueList() {
        try {
            const today = new Date();
            const oneDayLater = new Date(today);
            const threeDaysLater = new Date(today);

            oneDayLater.setDate(today.getDate() + 1);
            threeDaysLater.setDate(today.getDate() + 3);

            // Format the dates to 'YYYY-MM-DD'
            const oneDayLaterFormatted = oneDayLater
                .toISOString()
                .split('T')[0];
            const threeDaysLaterFormatted = threeDaysLater
                .toISOString()
                .split('T')[0];

            console.log('oneDayLaterFormatted', oneDayLaterFormatted);
            console.log('threeDaysLaterFormatted', threeDaysLaterFormatted);

            const duePremiums = await this.sequelize.query(
                `
            SELECT
                p.account_id,
                p.Amount,
                p.DueDate,
                a.AccountNumber,
                (SELECT PhoneNos from members where members.id = a.member_id) as PhoneNos
            FROM premiums p
            JOIN accounts a ON p.account_id = a.id
            WHERE a.ActiveStatus = true
            AND a.SchemeGroup != 'Loan'
            AND a.is_given_for_legal_process = false
            AND (p.DueDate = :oneDayLaterFormatted OR p.DueDate = :threeDaysLaterFormatted)
            AND p.PaidOn IS NULL
            `,
                {
                    replacements: {
                        oneDayLaterFormatted,
                        threeDaysLaterFormatted,
                    },
                    type: QueryTypes.SELECT,
                },
            );
            return duePremiums;
            // throw new Error('tgesrt');
        } catch (err) {
            throw new ValidationException({
                general: [err.message],
            });
        }
    }
    async getOverDueEmiList() {
        try {
            const today = new Date();
            const todayFormatted = today.toISOString().split('T')[0];

            console.log('todayFormatted', todayFormatted);

            const duePremiums = await this.sequelize.query(
                `
                WITH premium_data AS (
                    SELECT 
                        p.account_id,
                        COUNT(p.id) AS overdue_count,
                        SUM(p.Amount) AS total_due_amount,
                        MAX(p.DueDate) AS recent_due_date,
                        (SELECT MAX(DueDate) FROM premiums WHERE account_id = p.account_id) AS last_due_date
                    FROM premiums p
                    JOIN accounts a ON p.account_id = a.id
                    WHERE a.ActiveStatus = true
                    AND a.is_given_for_legal_process = false
                    AND p.DueDate <= :todayFormatted
                    AND p.PaidOn IS NULL
                    AND a.account_type NOT IN ('DDS', 'Loan Against Deposit')
                    AND (
                        (a.account_type = 'Recurring' AND a.MaturedStatus = false)
                        OR 
                        (a.account_type != 'Recurring')
                    )
                    GROUP BY p.account_id
                )
                SELECT 
                    pd.account_id,
                    pd.overdue_count,
                    pd.total_due_amount,
                    pd.recent_due_date,
                    pd.last_due_date,
                    a.AccountNumber,
                    a.account_type,
                    a.ActiveStatus,
                    a.MaturedStatus,
                    a.maturity_date,
                    m.PhoneNos,
                    m.member_no
                FROM premium_data pd
                JOIN accounts a ON pd.account_id = a.id
                JOIN members m ON a.member_id = m.id
                WHERE pd.last_due_date >= :todayFormatted;
                `,
                {
                    replacements: { todayFormatted },
                    type: QueryTypes.SELECT,
                },
            );

            return duePremiums;
        } catch (err) {
            throw new ValidationException({
                general: [err.message],
            });
        }
    }

    async getTimeOverDueEmiList() {
        try {
            const today = new Date();
            const todayFormatted = today.toISOString().split('T')[0];

            console.log('todayFormatted', todayFormatted);

            const duePremiums = await this.sequelize.query(
                `
                WITH premium_data AS (
                    SELECT 
                        p.account_id,
                        COUNT(p.id) AS overdue_count,
                        SUM(p.Amount) AS total_due_amount,
                    -- MAX(p.DueDate) AS recent_due_date,
                        (SELECT MAX(DueDate) FROM premiums WHERE account_id = p.account_id) AS last_due_date
                    FROM premiums p
                    JOIN accounts a ON p.account_id = a.id
                    WHERE a.ActiveStatus = true
                    AND a.is_given_for_legal_process = false
                --    AND p.DueDate <= :todayFormatted
                    AND p.PaidOn IS NULL
                    AND a.scheme_type = 'Loan'
                    
                    GROUP BY p.account_id
                )
                SELECT 
                    pd.account_id,
                    pd.overdue_count,
                    pd.total_due_amount,
                --  pd.recent_due_date,
                    pd.last_due_date,
                    a.AccountNumber,
                    a.ActiveStatus,
                    a.MaturedStatus,
                    a.maturity_date,
                    m.PhoneNos
                FROM premium_data pd
                JOIN accounts a ON pd.account_id = a.id
                JOIN members m ON a.member_id = m.id
                WHERE pd.last_due_date <= :todayFormatted;
            `,
                {
                    replacements: { todayFormatted },
                    type: QueryTypes.SELECT,
                },
            );

            return duePremiums;
        } catch (err) {
            throw new ValidationException({
                general: [err.message],
            });
        }
    }
    async getRDLastEmiList() {
        try {
            const today = new Date();
            const fiveDaysLater = new Date();
            fiveDaysLater.setDate(today.getDate() + 5);

            const fiveDaysLaterFormatted = fiveDaysLater
                .toISOString()
                .split('T')[0];

            console.log('Fetching due premiums for:', fiveDaysLaterFormatted);

            const duePremiums = await this.sequelize.query(
                `
            WITH premium_data AS (
                SELECT 
                    p.account_id,
                    COUNT(p.id) AS overdue_count,
                    SUM(p.Amount) AS total_due_amount,
                    MAX(p.DueDate) AS last_due_date
                FROM premiums p
                JOIN accounts a ON p.account_id = a.id
                WHERE a.ActiveStatus = TRUE
                AND a.MaturedStatus = FALSE
                AND p.PaidOn IS NULL
                AND a.account_type = 'Recurring'
                GROUP BY p.account_id
            )
            SELECT 
                pd.account_id,
                pd.overdue_count,
                pd.total_due_amount,
                pd.last_due_date,
                a.AccountNumber,
                a.ActiveStatus,
                a.MaturedStatus,
                a.maturity_date,
                m.PhoneNos
            FROM premium_data pd
            JOIN accounts a ON pd.account_id = a.id
            JOIN members m ON a.member_id = m.id
            WHERE pd.last_due_date = :fiveDaysLaterFormatted;
            `,
                {
                    replacements: { fiveDaysLaterFormatted },
                    type: QueryTypes.SELECT,
                },
            );

            return duePremiums;
        } catch (err) {
            throw new ValidationException({
                general: [err.message],
            });
        }
    }
}
