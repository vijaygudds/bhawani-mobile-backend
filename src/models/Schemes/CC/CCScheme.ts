import { DefaultScope, Table } from 'sequelize-typescript';
import Scheme from '../../Scheme';
@DefaultScope(() => ({
    where: {
        SchemeType: 'CC',
    },
}))
@Table
export default class CCScheme extends Scheme {}
