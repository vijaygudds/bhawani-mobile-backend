import Account from '../../Account';
import { DefaultScope, Table } from 'sequelize-typescript';

@DefaultScope(() => ({
    where: {
        account_type: 'FD',
        scheme_type: 'FixedAndMis',
    },
}))
@Table
export default class FDAccount extends Account {}
