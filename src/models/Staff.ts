import {
    BelongsTo,
    Column,
    ForeignKey,
    Model,
    Table,
} from 'sequelize-typescript';
import Branch from './Branch';
import { ValidationException } from '../qnatk/src/Exceptions/ValidationException';
import { DataTypes, Op } from 'sequelize';
import QRoles from 'src/qnatk/src/models/QRoles';

@Table({
    tableName: 'staffs',
    createdAt: 'created_at',
    updatedAt: false,
})
export default class Staff extends Model {
    @Column({
        allowNull: false,
        validate: {
            notEmpty: true, // ensures the username is not empty
            async isUnique(value: string) {
                // Custom async validator for checking if the username is unique
                const condition = this.id
                    ? { username: value, id: { [Op.ne]: this.id } }
                    : { username: value };
                const user = await Staff.findOne({ where: condition });
                if (user) {
                    throw new ValidationException({
                        user_name: ['username already in use'],
                    });
                }
                return true;
            },
            // You can add more custom validators here
        },
    })
    username: string;

    @Column
    password: string;

    @BelongsTo(() => Branch, 'branch_id')
    branch: Branch;

    @ForeignKey(() => QRoles)
    @Column({
        type: DataTypes.INTEGER,
    })
    q_role_id: number;

    @BelongsTo(() => QRoles, 'q_role_id')
    qRole: QRoles;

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
