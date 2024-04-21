import { BelongsTo, Column, Model, Table } from 'sequelize-typescript';
import Branch from './Branch';
import { ValidationException } from '../qnatk/src/Exceptions/ValidationException';

@Table({
    tableName: 'staffs',
    createdAt: 'created_at',
    updatedAt: false,
})
export default class Staff extends Model {
    @Column({
        allowNull: false,
        validate: {
            is: /^[a-z0-9\_\-]+$/i, // regex for alphanumeric characters, underscores, and hyphens
            notEmpty: true, // ensures the username is not empty
            isUnique(value: string) {
                // Custom async validator for checking if the username is unique
                return Staff.findOne({ where: { username: value } }).then(
                    (user) => {
                        if (user) {
                            throw new ValidationException({
                                user_name: ['username already in use'],
                            });
                        }
                    },
                );
            },
            // You can add more custom validators here
        },
    })
    username: string;

    @Column
    password: string;

    @BelongsTo(() => Branch, 'branch_id')
    branch: Branch;

    @Column
    AccessLevel: string;

    @Column
    name: string;
    @Column
    father_name: string;
    @Column
    mother_name: string;
    @Column
    is_active: boolean;
    @Column
    pan_no: string;
    @Column
    mobile_no: string;
    @Column
    DOB: Date;
    // not required created_at as field as we will define this above

    @Column
    role: string;
}
