import { DefaultScope, Table } from 'sequelize-typescript';
import MoAndRo from './MoAndRo';
@DefaultScope(() => ({
    where: {
        is_mo: true,
    },
}))
@Table
export default class Mo extends MoAndRo {}
