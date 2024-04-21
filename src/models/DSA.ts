import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
import { Member } from './Member';
import { DataTypes } from 'sequelize';

@Table({
    tableName: 'dsa',
    timestamps: false,
})
export class DSA extends Model {
    @Column
    name: string;

    phone_no_1: string;
    @Column
    phone_no_2: string;
    @Column
    email_id_1: string;
    @Column
    email_id_2: string;
    @Column
    username: string;
    @Column
    password: string;

    @ForeignKey(() => Member)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false, // This makes the account_id mandatory
    })
    member_id: number;

    @BelongsTo(() => Member, 'member_id')
    member: Member;
}
