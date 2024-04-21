import { DefaultScope, Table } from 'sequelize-typescript';
import Scheme from '../../Scheme';
@DefaultScope(() => ({
    where: {
        SchemeType: 'Default',
    },
}))
@Table
export default class DefaultScheme extends Scheme {}
