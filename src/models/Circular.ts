import { DefaultScope, Table } from 'sequelize-typescript';
import { PolicyAndCircular } from './PolicyAndCircular';
@DefaultScope(() => ({
    where: {
        is_circular: true,
    },
}))
@Table
export default class Circular extends PolicyAndCircular {}
