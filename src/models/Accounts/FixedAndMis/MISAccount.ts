import Account from '../../Account';
import { DefaultScope, Table } from 'sequelize-typescript';

@DefaultScope(() => ({
    where: {
        account_type: 'MIS',
        scheme_type: 'FixedAndMis',
    },
}))
@Table
export default class MISAccount extends Account {}
