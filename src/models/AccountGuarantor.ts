import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
import { Member } from './Member';
import { DataTypes } from 'sequelize';
import Account from './Account';

@Table({
    tableName: 'account_guarantors',
    createdAt: 'created_at',
    updatedAt: false,
})
export default class AccountGuarantors extends Model {
    @ForeignKey(() => Member)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false, // This makes the member_id mandatory
    })
    member_id: number;
    @BelongsTo(() => Member, 'member_id')
    member: Member;

    @ForeignKey(() => Account)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false, // This makes the member_id mandatory
    })
    account_id: number;
    @BelongsTo(() => Account, 'account_id')
    account: Account;
}
