import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { AfterHookParamsWithFiles } from 'src/qnatk/src';
import { SmsService } from 'src/sms/sms.service';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { MyDate } from 'src/helper/my-date';
import { Op } from 'sequelize';

@Injectable()
export class AfterActionSendSMS extends BaseHook {
    priority = 3;

    constructor(
        private smsService: SmsService,
        @InjectModel(AccountTransactionRow)
        private transactionRowModel: typeof AccountTransactionRow,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<DefaultAccount>,
        transaction: Transaction,
        // extraInfo: any,
        // passedExtraData: Record<string, any> | undefined,
    ): Promise<AfterHookParamsWithFiles<any>> {
        console.log('previousData SMSMdfljdl', previousData.data);

        const openingTransactionCr = await this.transactionRowModel.sum(
            'amountCr',
            {
                where: {
                    account_id: previousData.modelInstance.id,
                    transaction_type_id: { [Op.in]: [10, 99] },
                    // created_at: {
                    //     [Op.lt]: from_date,
                    // },
                },
                transaction,
            },
        );

        console.log('Transaction CR===>', openingTransactionCr);
        const openingTransactionDr = await this.transactionRowModel.sum(
            'amountDr',
            {
                where: {
                    account_id: previousData.modelInstance.id,
                    transaction_type_id: { [Op.in]: [10, 99] },
                    // created_at: {
                    //     [Op.lt]: from_date,
                    // },
                },
                transaction,
            },
        );
        console.log('Transaction DR===>', openingTransactionDr);
        const balance = openingTransactionCr - openingTransactionDr;
        console.log('balance', balance);
        // const tempId = '1007739651839230196';
        const tempId = '1007386078535974211';
        const apiRequest = 'Unicode';
        const currentDate = new MyDate(
            previousData.user.workingDate,
        ).toStringFormatDate();
        // const msg = `Dear Member, Your account ${
        //     previousData.modelInstance.AccountNumber
        // } has been credited with amount ${
        //     previousData.data.Amount
        // } on ${previousData.user.workingDate.toString()} From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
        const msg = `प्रिय सदस्य, आपके खाते ${previousData.modelInstance.AccountNumber} में दिनांक ${currentDate} को ${previousData.data.Amount}/- की राशि जमा कर दी गई है। अकाउंट बैलेंस ${balance}/- BCCS LTD.-9509619500`;
        // throw new Error('jflskdfjslfj');
        const sendSMS = this.smsService.sendMessageToMember(
            previousData.modelInstance.member_id,
            msg,
            tempId,
            apiRequest,
        );
        console.log('sendSMS => ', sendSMS);
        // throw new Error('jflskdfjslfj');

        return previousData;
    }
}
