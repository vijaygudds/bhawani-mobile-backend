import { BelongsTo, Column, Model, Table } from 'sequelize-typescript';
import Branch from './Branch';
import { DataTypes } from 'sequelize';
//import { Member } from './Member';

@Table({
    tableName: 'closings',
    timestamps: false,
})
export default class Closing extends Model {
    @Column
    daily: Date;
    @Column
    weekly: Date;
    @Column
    monthly: Date;
    @Column
    halfyearly: Date;
    @Column
    yearly: Date;

    @BelongsTo(() => Branch, 'branch_id')
    branch: Branch;

    // add new field called closing with enum of 'OFF', 'AUTO', 'MANUAL' and default value 'OFF'
    @Column({
        type: DataTypes.ENUM('OFF', 'AUTO', 'MANUAL'),
        defaultValue: 'OFF',
    })
    closing: string;

    @Column
    dry_run: boolean;
}
