import { DefaultScope, Table } from 'sequelize-typescript';
import Scheme from '../../Scheme';

@DefaultScope(() => ({
    where: {
        SchemeType: 'SavingAndCurrent',
        type: 'Current',
    },
}))
@Table
export default class CurrentScheme extends Scheme {}
