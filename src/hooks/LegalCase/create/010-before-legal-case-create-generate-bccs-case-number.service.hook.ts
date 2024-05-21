import { Injectable } from '@nestjs/common';
import { BeforeHookParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction, QueryTypes } from 'sequelize';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import { LegalCase } from 'src/models/Legal/LegalCase';
import { Sequelize } from 'sequelize-typescript';
// import { Sequelize, QueryTypes } from 'sequelize'; // Import QueryTypes from sequelize

@Injectable()
export class LegalCaseCreateGenerateBccsCaseNumber extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        @InjectModel(LegalCase) private caseModel: typeof LegalCase,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        const result: any[] = await this.sequelize.query(
            `SELECT MAX(CAST(bccs_file_no AS UNSIGNED)) as max_case_no FROM account_legal_case`,
            {
                type: QueryTypes.SELECT, // Use the imported QueryTypes here
                transaction,
            },
        );
        console.log('result==== ', result);

        console.log('result  ', result);

        if (result.length > 0) {
            const maxCaseNo: number = result[0].max_case_no;
            console.log('before case   ', maxCaseNo);
            previousData.data.bccs_file_no = maxCaseNo + 1;
            console.log('after case   ', previousData.data.bccs_file_no);
        } else {
            previousData.data.bccs_file_no = 1;
        }
        return previousData;
    }
}
