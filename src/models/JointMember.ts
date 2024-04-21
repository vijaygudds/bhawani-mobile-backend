import { BelongsTo, Column, Model, Table } from 'sequelize-typescript';
import { Member } from './Member';
import Account from './Account';
import { DataTypes } from 'sequelize';

@Table({
    tableName: 'jointmembers',
    timestamps: false,
})
export default class JointMember extends Model {
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false, // This makes the member_id mandatory
    })
    member_id: number;

    @BelongsTo(() => Member, 'member_id')
    member: Member;

    @Column({
        type: DataTypes.INTEGER,
        allowNull: false, // This makes the member_id mandatory
    })
    account_id: number;
    @BelongsTo(() => Account, 'account_id')
    account: Account;
}
