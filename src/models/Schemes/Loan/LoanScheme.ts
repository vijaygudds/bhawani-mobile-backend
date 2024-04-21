import { DefaultScope, Table } from 'sequelize-typescript';
import Scheme from '../../Scheme';

@DefaultScope(() => ({
    where: {
        SchemeType: 'Loan',
    },
}))
@Table
export default class LoanScheme extends Scheme {}
