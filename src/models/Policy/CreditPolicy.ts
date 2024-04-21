import { DefaultScope, Table } from 'sequelize-typescript';
import Policy from '../Policy';
@DefaultScope(() => ({
    where: {
        policy_type: 'Credit',
    },
}))
@Table
export default class CreditPolicy extends Policy {}
