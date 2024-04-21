import Account from '../../Account';
import { DefaultScope, Table } from 'sequelize-typescript';

@DefaultScope(() => ({
    where: {
        scheme_type: 'Loan',
    },
}))
@Table
export default class LoanAccount extends Account {}
