import { DefaultScope, Table } from 'sequelize-typescript';
import { PolicyAndCircular } from './PolicyAndCircular';
@DefaultScope(() => ({
    where: {
        is_policy: true,
    },
}))
@Table
export default class Policy extends PolicyAndCircular {}
