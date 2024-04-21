import { DefaultScope, Table } from 'sequelize-typescript';
import Supplier from 'src/models/Memorandum/Supplier';

@DefaultScope(() => ({
    where: {
        type: 'Supplier',
    },
}))
@Table
export default class StockSupplier extends Supplier {}
