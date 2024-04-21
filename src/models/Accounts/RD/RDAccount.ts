import Account from '../../Account';
import { DefaultScope, Table } from 'sequelize-typescript';

@DefaultScope(() => ({
    where: {
        scheme_type: 'Recurring',
    },
}))
@Table
export default class RDAccount extends Account {}
