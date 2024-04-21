import { DefaultScope, Table } from 'sequelize-typescript';
import { Dealer } from 'src/models/Dealer';

@DefaultScope(() => ({
    where: {
        type: 'Dealer',
    },
}))
@Table
export default class StockDealer extends Dealer {}
