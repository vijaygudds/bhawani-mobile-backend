import { Column, HasMany, Model, Table } from 'sequelize-typescript';
import Account from './Account';

@Table({
    tableName: 'telecaller',
    timestamps: false,
})
export default class TeleCaller extends Model {
    @Column
    name: string;

    @Column
    is_active: boolean;

    @HasMany(() => Account)
    account: Account[];
}
