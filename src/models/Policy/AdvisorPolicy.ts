import { DefaultScope, Table } from 'sequelize-typescript';
import Policy from '../Policy';
@DefaultScope(() => ({
    where: {
        policy_type: 'Advisor',
    },
}))
@Table
export default class AdvisorPolicy extends Policy {}
