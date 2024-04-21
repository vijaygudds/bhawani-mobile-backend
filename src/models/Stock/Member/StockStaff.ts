import { DefaultScope, Table } from 'sequelize-typescript';
import Staff from 'src/models/Staff';

@DefaultScope(() => ({
    where: {
        type: 'Staff',
    },
}))
@Table
export default class StockStaff extends Staff {}
