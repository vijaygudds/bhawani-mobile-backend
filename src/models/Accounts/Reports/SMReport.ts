import { Op } from 'sequelize';
import { Table, Scopes, Sequelize } from 'sequelize-typescript';
import SMAccount from '../SM/SMAccount';
import { Member } from 'src/models/Member';
import Branch from 'src/models/Branch';

@Scopes(() => ({
    zeroBalanceActiveSM: {
        attributes: {
            include: [
                'SMReports.id',
                'AccountNumber',
                'scheme_type',
                'account_type',
                'MaturedStatus',
                'Group',
                'OpeningBalanceCr',
                'OpeningBalanceDr',
                'CurrentBalanceCr',
                'CurrentBalanceDr',
                [
                    Sequelize.literal(
                        `(SMReports.OpeningBalanceCr + SMReports.CurrentBalanceCr) - (SMReports.OpeningBalanceDr + SMReports.CurrentBalanceDr)`,
                    ),
                    'Balances',
                ],
            ],
        },
        // include: [
        //     {
        //         model: Member,
        //         as: 'member',
        //         attributes: [
        //             ['id', 'member_id'], // Alias the id field
        //             'name',
        //             'member_no',
        //             'FatherName',
        //             'CurrentAddress',
        //             'PermanentAddress',
        //             'FatherOrHusbandName',
        //             'landmark',
        //             'tehsil',
        //             'PhoneNos',
        //             'created_at',
        //             'is_active',
        //             'title',
        //             'city',
        //             'FilledForm60',
        //             'RelationWithFatherField',
        //         ],
        //     },
        // ],
        where: {
            account_type: 'SM',
            scheme_name: 'Share Capital',
            ActiveStatus: 1,
            [Op.and]: Sequelize.literal(
                `(OpeningBalanceCr + CurrentBalanceCr) - (OpeningBalanceDr + CurrentBalanceDr) = 0`,
            ),
        },
    },
    zeroBalanceInActiveSM: {
        attributes: {
            include: [
                'SMReports.id',
                'AccountNumber',
                'scheme_type',
                'account_type',
                'MaturedStatus',
                'Group',
                'OpeningBalanceCr',
                'OpeningBalanceDr',
                'CurrentBalanceCr',
                'CurrentBalanceDr',
                [
                    Sequelize.literal(
                        `(SMReports.OpeningBalanceCr + SMReports.CurrentBalanceCr) - (SMReports.OpeningBalanceDr + SMReports.CurrentBalanceDr)`,
                    ),
                    'Balances',
                ],
            ],
        },
        // include: [
        //     {
        //         model: Member,
        //         as: 'member',
        //         attributes: [
        //             ['id', 'member_id'], // Alias the id field,
        //             'name',
        //             'member_no',
        //             'FatherName',
        //             'CurrentAddress',
        //             'PermanentAddress',
        //             'FatherOrHusbandName',
        //             'landmark',
        //             'tehsil',
        //             'PhoneNos',
        //             'created_at',
        //             'is_active',
        //             'title',
        //             'city',
        //             'FilledForm60',
        //             'RelationWithFatherField',
        //         ],
        //     },
        // ],
        where: {
            account_type: 'SM',
            scheme_name: 'Share Capital',
            ActiveStatus: 0,
            [Op.and]: Sequelize.literal(
                `(SMReports.OpeningBalanceCr + SMReports.CurrentBalanceCr) - (SMReports.OpeningBalanceDr + SMReports.CurrentBalanceDr) = 0`,
            ),
        },
    },
    zeroBalanceAllSM: {
        attributes: {
            include: [
                'SMReports.id',
                'AccountNumber',
                'scheme_type',
                'account_type',
                'MaturedStatus',
                'Group',
                'OpeningBalanceCr',
                'OpeningBalanceDr',
                'CurrentBalanceCr',
                'CurrentBalanceDr',
                [
                    Sequelize.literal(
                        `(SMReports.OpeningBalanceCr + SMReports.CurrentBalanceCr) - (SMReports.OpeningBalanceDr + SMReports.CurrentBalanceDr)`,
                    ),
                    'Balances',
                ],
            ],
        },
        // include: [
        //     {
        //         model: Member,
        //         as: 'member',
        //         attributes: [
        //             ['id', 'member_id'], // Alias the id field
        //             'name',
        //             'member_no',
        //             'FatherName',
        //             'CurrentAddress',
        //             'PermanentAddress',
        //             'FatherOrHusbandName',
        //             'landmark',
        //             'tehsil',
        //             'PhoneNos',
        //             'created_at',
        //             'is_active',
        //             'title',
        //             'city',
        //             'FilledForm60',
        //             'RelationWithFatherField',
        //         ],
        //     },
        // ],
        where: {
            [Op.and]: Sequelize.literal(
                `(SMReports.OpeningBalanceCr + SMReports.CurrentBalanceCr) - (SMReports.OpeningBalanceDr + SMReports.CurrentBalanceDr) = 0`,
            ),
        },
    },
}))
@Table
export default class SMReports extends SMAccount {}
