import { DefaultScope, HasMany, Table } from 'sequelize-typescript';
import MoAndRo from './MoAndRo';
import Account from './Account';
@DefaultScope(() => ({
    where: {
        is_ro: true,
    },
}))
@Table
export default class Ro extends MoAndRo {
    @HasMany(() => Account)
    assoAccount: Account[];
}
