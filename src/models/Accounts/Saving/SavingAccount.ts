import Account from '../../Account';
import { DefaultScope, Table } from 'sequelize-typescript';

@DefaultScope(() => ({
    where: {
        account_type: 'Saving',
        scheme_type: 'SavingAndCurrent',
    },
}))
@Table
export default class SavingAccount extends Account {}
