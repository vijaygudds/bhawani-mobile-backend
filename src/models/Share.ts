import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
// import { Member } from './Member';
import ShareCertificate from './ShareCertificate';
import { DataTypes } from 'sequelize';
import { Member } from './Member';
// import {ShareCertificate} from './ShareCertificate';

@Table({
    tableName: 'share',
    timestamps: false,
})
export default class Share extends Model {
    @Column
    @ForeignKey(() => Member)
    current_member_id: number;
    @BelongsTo(() => Member, 'current_member_id')
    shareMember: Member;
    @Column
    no: number;

    @Column
    status: string;
    @Column
    ActiveStatus: boolean;
    @Column
    buyback_locking_months: string;
    @Column
    transfer_locking_months: string;

    @ForeignKey(() => ShareCertificate)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: true, // This makes the scheme_id mandatory
    })
    share_certificate_id: number;

    @BelongsTo(() => ShareCertificate, 'share_certificate_id')
    shareCertificate: ShareCertificate;
}
