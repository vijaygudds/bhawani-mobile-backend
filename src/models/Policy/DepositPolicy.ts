import { DefaultScope, Table } from 'sequelize-typescript';
import Policy from '../Policy';
@DefaultScope(() => ({
    where: {
        policy_type: 'Deposit',
    },
}))
@Table
export default class DepositPolicy extends Policy {}
