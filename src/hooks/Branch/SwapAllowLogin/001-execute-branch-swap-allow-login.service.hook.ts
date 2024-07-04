import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { AuthService } from 'src/auth/auth.service';
import Branch from 'src/models/Branch';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteBranchSwapAllowLoginHook extends BaseHook {
    priority = 1;
    constructor(
        @InjectModel(Branch)
        private branchModel: typeof Branch,
        private authService: AuthService,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<Branch>,
        transaction: any,
    ): Promise<any> {
        console.log('Mark  Allow Login or NOt');

        try {
            // Find all branches where id != 1 and is_active = true
            const branches = await this.branchModel.findAll({
                where: {
                    id: { [Op.ne]: 1 },
                    // is_active: true,
                },
                transaction,
            });
            console.log('branches', branches);

            const currentAllowLogin = branches[0].allow_login;
            // Update allow_login field for each branch
            for (const branch of branches) {
                branch.allow_login = !currentAllowLogin;
                await branch.save({ transaction });
            }

            this.authService.branchesAllowedLogin = !currentAllowLogin;
        } catch (error) {
            console.error('Error updating branches:', error);
            // Handle error
        }

        return previousData;
    }
}
