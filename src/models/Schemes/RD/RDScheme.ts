import { DefaultScope, Table } from 'sequelize-typescript';
import Scheme from '../../Scheme';
@DefaultScope(() => ({
    where: {
        SchemeType: 'Recurring',
    },
}))
@Table
export default class RDScheme extends Scheme {}
