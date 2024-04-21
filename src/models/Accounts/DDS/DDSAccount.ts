import Account from '../../Account';
import { DefaultScope, Table } from 'sequelize-typescript';

@DefaultScope(() => ({
    where: {
        account_type: 'dds',
    },
}))
@Table
export default class DDSAccount extends Account {}
