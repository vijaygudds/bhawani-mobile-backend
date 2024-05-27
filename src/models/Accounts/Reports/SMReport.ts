import { Op } from 'sequelize';
import { Table, Scopes, Sequelize } from 'sequelize-typescript';
import SMAccount from '../SM/SMAccount';

@Scopes(() => ({
    zeroBalanceActiveSM: {
        attributes: {
            include: [
                'id',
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
                'id',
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
                'id',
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
        where: {
            [Op.and]: Sequelize.literal(
                `(SMReports.OpeningBalanceCr + SMReports.CurrentBalanceCr) - (SMReports.OpeningBalanceDr + SMReports.CurrentBalanceDr) = 0`,
            ),
        },
    },
}))
@Table
export default class SMReports extends SMAccount {}
