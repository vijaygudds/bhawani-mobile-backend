import { UserDTO } from '../../dto/user-token.dto';
import { MyDate } from '../../helper/my-date';

export const getTestUser = (workingDate: string): UserDTO => {
    return {
        id: 2,
        username: 'ceo',
        branch_id: 2,
        branch: {
            name: 'Udaipur',
            address:
                '10, Near Dudhiya Ganesh Ji Temple,  Sajjan Garh, Udaipur (Raj) 313001',
            Code: 'UDR',
            id: 2,
            PerformClosings: true,
            SendSMS: true,
            published: true,
        },
        workingDate: new MyDate(workingDate),
        AccessLevel: '80',
        name: 'ceo',
        father_name: 'bhawanicredit',
        mother_name: '',
        is_active: true,
        pan_no: '',
        mobile_no: '',
        DOB: '',
        created_at: '',
    };
};
