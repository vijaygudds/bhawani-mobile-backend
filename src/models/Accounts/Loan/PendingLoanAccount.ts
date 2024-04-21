import Account from '../../Account';
import { Column, Table } from 'sequelize-typescript';
import { DataTypes } from 'sequelize';

@Table({
    tableName: 'accounts_pending',
})
export default class PendingLoanAccount extends Account {
    @Column({
        type: DataTypes.BOOLEAN,
        defaultValue: false,
    })
    is_approved: boolean;
}
