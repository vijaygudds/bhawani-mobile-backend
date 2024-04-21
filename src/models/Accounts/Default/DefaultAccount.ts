import Account from '../../Account';
import { DefaultScope, Table } from 'sequelize-typescript';
@DefaultScope(() => ({
    where: {
        account_type: 'Default',
        scheme_type: 'Default',
    },
}))
@Table
export default class DefaultAccount extends Account {}
