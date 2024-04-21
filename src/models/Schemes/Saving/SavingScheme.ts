import { DefaultScope, Table } from 'sequelize-typescript';
import Scheme from '../../Scheme';
@DefaultScope(() => ({
    where: {
        SchemeType: 'SavingAndCurrent',
        type: 'Saving',
    },
}))
@Table
export default class SavingScheme extends Scheme {}
