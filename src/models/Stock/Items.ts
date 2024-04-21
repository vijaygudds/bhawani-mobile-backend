import {
    BelongsTo,
    Column,
    ForeignKey,
    HasMany,
    Model,
    Table,
} from 'sequelize-typescript';
import Category from './Category';
import StockTransaction from './StockTransaction';
// import { ValidationException } from '../qnatk/src/Exceptions/ValidationException';
// import { BelongsTo, DataTypes } from 'sequelize';

@Table({
    tableName: 'stocknew_items',
    timestamps: false,
})
export default class Items extends Model {
    @Column
    name: string;
    @Column /* ({
        validate: {
            isUnique(value: string) {
                // Custom async validator for checking if the username is unique
                return Items.findOne({ where: { code: value } }).then(
                    (code) => {
                        if (code) {
                            throw new ValidationException({
                                code: ['Code Number in use'],
                            });
                        }
                    },
                );
            },
            // You can add more custom validators here
        },
    }) */
    code: string;
    @Column
    description: string;
    @Column
    is_active: boolean;
    @Column
    is_fixed_asset: boolean;

    @ForeignKey(() => Category)
    @Column
    category_id: number;

    @HasMany(() => StockTransaction)
    itemTransaction: StockTransaction[];

    @BelongsTo(() => Category, 'category_id')
    stockCategory: Category;
}
