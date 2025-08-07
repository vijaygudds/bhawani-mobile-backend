import { DataTypes } from 'sequelize';
import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
import { DSA } from './DSA';

@Table({
    tableName: 'dealers',
    timestamps: false,
})
export class Dealer extends Model {
    @Column
    name: string;

    @Column({
        field: 'Address',
    })
    address: string;

    @Column
    loan_panelty_per_day: string;
    @Column
    time_over_charge: string;
    @Column
    dealer_monthly_date: string;
    @Column
    properitor_name: string;
    @Column
    properitor_phone_no_1: string;
    @Column
    properitor_phone_no_2: string;
    @Column
    email_id_1: string;
    @Column
    email_id_2: string;
    @Column
    product: string;
    @Column
    username: string;
    @Column
    password: string;
    @Column
    ActiveStatus: boolean;

    // @ForeignKey(() => DSA)
    // @Column({
    //     type: DataTypes.INTEGER,
    //     allowNull: false, // This makes the account_id mandatory
    // })
    @Column
    dsa_id: number;

    // @BelongsTo(() => DSA, 'dsa_id')
    // dsa: DSA;

    @Column
    agreement_valid_till: Date;

    @Column({
        type: DataTypes.JSON,
        get() {
            const rawValue = this.getDataValue('extra_info');
            try {
                return typeof rawValue === 'string'
                    ? JSON.parse(rawValue)
                    : rawValue;
            } catch (error) {
                console.log('rawValue', rawValue);
                console.error('Error parsing JSON for extra_info', error);
                return null; // or return rawValue if you prefer
            }
        },
        set(value: Record<string, unknown> | string) {
            // Setter: Automatically stringify the JSON object when assigned, if necessary
            this.setDataValue(
                'extra_info',
                typeof value === 'string' ? JSON.parse(value) : value,
            );
        },
    })
    extra_info: Record<string, unknown>;
}
