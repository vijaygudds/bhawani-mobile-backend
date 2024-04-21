import { DefaultScope, Table } from 'sequelize-typescript';
import Scheme from '../../Scheme';

@DefaultScope(() => ({
    where: {
        SchemeType: 'FixedAndMIS',
        type: 'FD',
    },
}))
@Table
export default class FDScheme extends Scheme {}
