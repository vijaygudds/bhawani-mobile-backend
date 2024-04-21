import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
import { DataTypes } from 'sequelize';
import Account from './Account';
import { Member } from './Member';

@Table({
    tableName: 'member_documnets',
    createdAt: 'submitted_on',
    updatedAt: false,
})
export default class MemberDocuments extends Model {
    @ForeignKey(() => Account)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false,
    })
    accounts_id: number;

    @BelongsTo(() => Account, 'accounts_id')
    accountMemberDocuments: Account;

    @ForeignKey(() => Member)
    @Column({
        type: DataTypes.INTEGER,
    })
    member_id: number;

    @BelongsTo(() => Member, 'member_id')
    memberDocuments: Member;
    @Column
    description: string;
    @Column
    name: string;
    @Column
    submitted_on: Date;
    @Column
    doc_image: string;
}
