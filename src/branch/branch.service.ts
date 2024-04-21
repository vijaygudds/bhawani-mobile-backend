import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import Branch from '../models/Branch';

@Injectable()
export class BranchService {
    private branchCodes: Map<number, string> = new Map();
    constructor(@InjectModel(Branch) private branchModel: typeof Branch) {}

    async getBranchCode(branch_id: number): Promise<string> {
        if (this.branchCodes.has(branch_id)) {
            return this.branchCodes.get(branch_id);
        } else {
            const branch = await this.branchModel.findOne({
                where: { id: branch_id },
            });
            this.branchCodes.set(branch_id, branch.Code);
            return branch.Code;
        }
    }
}
