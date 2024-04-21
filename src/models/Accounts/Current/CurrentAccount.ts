import Account from '../../Account';
import { DefaultScope, Table } from 'sequelize-typescript';

@DefaultScope(() => ({
    where: {
        account_type: 'Current',
        scheme_type: 'SavingAndCurrent',
    },
}))
@Table
export default class CurrentAccount extends Account {}
