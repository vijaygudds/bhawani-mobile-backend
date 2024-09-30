import {
    BelongsTo,
    Column,
    CreatedAt,
    ForeignKey,
    HasMany,
    Model,
    Table,
} from 'sequelize-typescript';
import Share from './Share';
import { DataTypes } from 'sequelize';
import { Member } from './Member';
//import { Member } from './Member';

@Table({
    tableName: 'share_certificate',
    createdAt: 'created_at',
    updatedAt: 'submitted_at',
})
export default class ShareCertificate extends Model {
    @Column
    name: number;
    @Column
    issued: string;
    @Column
    status: string;
    @Column
    submitted_at: Date;
    @Column
    ActiveStatus: boolean;
    @CreatedAt
    created_at: Date;
    @ForeignKey(() => Member)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: true, // This makes the scheme_id mandatory
    })
    current_member_id: number;

    @BelongsTo(() => Member, 'current_member_id')
    smAccountMember: Member;

    @HasMany(() => Share, 'share_certificate_id')
    shares: Share[];
}
