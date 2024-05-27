import { Op } from 'sequelize';
import { Table, Scopes, Sequelize } from 'sequelize-typescript';
import Account from 'src/models/Account';

@Scopes(() => ({
    zeroBalanceActiveSM: {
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
        where: {
            account_type: 'SM',
            scheme_name: 'Share Capital',
            [Op.and]: Sequelize.literal(
                `(SMReports.OpeningBalanceCr + SMReports.CurrentBalanceCr) - (SMReports.OpeningBalanceDr + SMReports.CurrentBalanceDr) = 0`,
            ),
        },
    },
}))
@Table
export default class SMReports extends Account {}
