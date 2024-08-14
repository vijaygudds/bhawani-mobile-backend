import {
    BelongsTo,
    Column,
    ForeignKey,
    HasMany,
    Model,
    Table,
} from 'sequelize-typescript';
import { DataTypes } from 'sequelize';
import Account from './Account';
import MoAndRo from './MoAndRo';

@Table({
    tableName: 'mo_account_association',
    timestamps: false,
})
export default class RoAccountAssociation extends Model {
    @ForeignKey(() => MoAndRo)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false,
    })
    mo_id: number;

    @BelongsTo(() => MoAndRo, 'mo_id')
    moandro: MoAndRo;

    @ForeignKey(() => Account)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false,
    })
    account_id: number;
    @BelongsTo(() => Account, 'account_id')
    account: Account;

    @Column
    from_date: Date;

    @Column
    _to_date: Date;
    @Column
    get to_date(): Date {
        return this._to_date || new Date();
    }
    @Column
    type: string;
}
