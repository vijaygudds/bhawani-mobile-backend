import { DataTypes } from 'sequelize';
import { Column, Model, Table } from 'sequelize-typescript';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Table({
    tableName: 'branches',
    timestamps: false,
})
export default class Branch extends Model {
    @Column({
        allowNull: false,
        validate: {
            is: {
                args: /^[a-z0-9\_\-]+$/i,
                msg: 'BRanch name must be alphanumeric',
            },
            notEmpty: true, // ensures the name is not empty
            isUnique(value: string) {
                // Custom async validator for checking if the username is unique
                return Branch.findOne({ where: { name: value } }).then(
                    (name) => {
                        if (name) {
                            throw new ValidationException({
                                name: ['name already in use'],
                            });
                        }
                    },
                );
            },
            // You can add more custom validators here
        },
    })
    name: string;

    @Column
    address: string;

    @Column
    Code: string;
    @Column
    PerformClosings: boolean;
    @Column
    SendSMS: boolean;
    @Column
    published: boolean;
    @Column
    next_voucher_no: number;
    @Column
    allow_login: boolean;
    @Column({
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        // allowNull: false, // This makes the member_id mandatory
    })
    is_active: boolean;
    @Column
    agreement_date: Date;
    @Column
    agreement_tanure: string;
    @Column
    rent: number;
    @Column
    security_deposit: number;
    @Column
    insurance_date: number;
    @Column
    insurance_tanure: string;
    @Column
    branch_establishment_date: Date;
}
