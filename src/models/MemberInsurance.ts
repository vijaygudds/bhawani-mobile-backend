import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
import Account from './Account';
import { DataTypes } from 'sequelize';
import { Member } from './Member';

@Table({
    tableName: 'member_insurance',
    timestamps: false,
})
export class MemberInsurance extends Model {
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
    accounts_id: number;
    @BelongsTo(() => Account, 'accounts_id')
    account: Account;

    @Column
    name: string;

    @Column
    insurance_start_date: Date;

    @Column
    insurance_duration: string;

    @Column
    narration: string;

    @Column
    next_insurance_due_date: string;

    @Column
    is_renew: boolean;
}
