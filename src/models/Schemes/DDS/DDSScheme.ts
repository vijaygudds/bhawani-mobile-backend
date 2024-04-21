import { DefaultScope, Table } from 'sequelize-typescript';
import Scheme from '../../Scheme';

@DefaultScope(() => ({
    where: {
        SchemeType: 'DDS',
    },
}))
@Table
export default class DDSScheme extends Scheme {}
