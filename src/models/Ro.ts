import { DefaultScope, Table } from 'sequelize-typescript';
import MoAndRo from './MoAndRo';
@DefaultScope(() => ({
    where: {
        is_ro: true,
    },
}))
@Table
export default class Ro extends MoAndRo {}
