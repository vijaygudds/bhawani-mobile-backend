import { DefaultScope, Table } from 'sequelize-typescript';
import Scheme from '../../Scheme';

@DefaultScope(() => ({
    where: {
        SchemeType: 'FixedAndMIS',
        type: 'MIS',
    },
}))
@Table
export default class MisScheme extends Scheme {}
