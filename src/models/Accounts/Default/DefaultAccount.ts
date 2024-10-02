import { Op } from 'sequelize';
import Account from '../../Account';
import { DefaultScope, Table } from 'sequelize-typescript';
@DefaultScope(() => ({
    where: {
        [Op.or]: {
            DefaultAC: 1,
            account_type: 'Default',
        },
        scheme_type: 'Default',
    },
}))
@Table
export default class DefaultAccount extends Account {}
