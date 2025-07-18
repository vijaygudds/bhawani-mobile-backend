import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { AfterHookParamsWithFiles } from 'src/qnatk/src';
import { SmsService } from 'src/sms/sms.service';
import { MyDate } from 'src/helper/my-date';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class AfterSavingWithdrawalActionSendSMS extends BaseHook {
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
        console.log('previousData SMSMdfljdl', previousData.modelInstance);
        const openingCr =
            parseFloat(previousData.modelInstance.OpeningBalanceCr) || 0;
        const openingDr =
            parseFloat(previousData.modelInstance.OpeningBalanceDr) || 0;
        // const currentCr = previousData.modelInstance.CurrentBalanceCr;
        // const currentDr = previousData.modelInstance.CurrentBalanceDr;
        // const balance = (currentCr + openingCr - currentDr + openingDr).toFixed(
        //     3,
        // );
        const openingTransactionCr = await this.transactionRowModel.sum(
            'amountCr',
            {
                where: {
                    account_id: previousData.modelInstance.id,
                    // created_at: {
                    //     [Op.lt]: from_date,
                    // },
                },
                transaction,
            },
        );

        console.log('Transaction CR===>', openingTransactionCr);
        console.log('openingCr===>', openingCr);
        const openingTransactionDr = await this.transactionRowModel.sum(
            'amountDr',
            {
                where: {
                    account_id: previousData.modelInstance.id,
                    // created_at: {
                    //     [Op.lt]: from_date,
                    // },
                },
                transaction,
            },
        );
        console.log('Transaction DR===>', openingTransactionDr);
        // const balance = openingTransactionCr - openingTransactionDr;
        const balance = (
            openingTransactionCr +
            openingCr -
            openingTransactionDr +
            openingDr
        ).toFixed(3);
        const CurrentDate = new MyDate(
            previousData.user.workingDate,
        ).toStringFormatDate();
        console.log('CurrentDate => ', CurrentDate);
        console.log('balance => ', balance);
        if (previousData.data.credit_account.scheme_name === 'Cash Account') {
            // const tempId = '1007670382602850486';
            // const msg = `BCCS LTD. Acc ${previousData.modelInstance.AccountNumber} Debited Rs. ${previousData.data.Amount} on ${previousData.user.workingDate} CASH WDL. Avb Bal Rs. ${balance} To Dispute Call 9509619500`;
            // console.log('Message  => ', msg);
            const tempId = '1007294091872141895';
            const apiRequest = 'Unicode';
            const msg = `प्रिय सदस्य, आपके खाते ${previousData.modelInstance.AccountNumber} से दिनांक ${CurrentDate} को ${previousData.data.Amount}/- की राशि निकासी की गई है।शेष राशि ${balance}/- BCCS - LTD +91 9509619500`;
            console.log('Message  => ', msg);
            // throw new Error('msg');
            // const msg = `Dear Member, Your account ${
            //     previousData.modelInstance.AccountNumber
            // } has been credited with amount ${
            //     previousData.data.Amount
            // } on ${previousData.user.workingDate.toString()} From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
            const sendSMS = await this.smsService.sendMessageToMember(
                previousData.modelInstance.member_id,
                msg,
                tempId,
                apiRequest,
            );
            // throw new Error('trans');
            console.log('sendSMS => ', sendSMS);
        }
        // throw new Error('jflskdfjslfj');

        return previousData;
    }
}
