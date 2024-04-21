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
import Share from './Share';
// import {ShareCertificate} from './ShareCertificate';

@Table({
    tableName: 'share_history',
    timestamps: false,
})
export default class ShareHistory extends Model {
    @Column
    from_date: Date;
    @Column
    final_to_date: Date;

    @Column
    no: number;

    @Column
    status: string;
    @Column
    buyback_locking_months: string;
    @Column
    transfer_locking_months: string;

    @ForeignKey(() => Member)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false, // This makes the scheme_id mandatory
    })
    member_id: number;

    @BelongsTo(() => Member, 'member_id')
    member: ShareCertificate;

    @ForeignKey(() => Share)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false, // This makes the scheme_id mandatory
    })
    share_id: number;

    @BelongsTo(() => Share, 'share_id')
    share: ShareCertificate;

    @ForeignKey(() => ShareCertificate)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false, // This makes the scheme_id mandatory
    })
    share_certificate_id: number;

    @BelongsTo(() => ShareCertificate, 'share_certificate_id')
    shareCertificate: ShareCertificate;
}
