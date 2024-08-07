export enum HookNames {
    BEFORE_MEMBER_CREATE = 'beforeCreate:Member',
    AFTER_MEMBER_CREATE = 'afterCreate:Member',

    EXECUTE_MEMBER_BLACKLIST = 'execute:Member:blacklist',
    EXECUTE_MEMBER_DEACTIVATE = 'execute:Member:deactivate',

    EXECUTE_MEMBER_ACTIVATE = 'execute:Member:activate',

    EXECUTE_MEMBER_Edit = 'execute:Member:editMember',

    AFTER_DDS_SCHEME_CREATE = 'afterCreate:DDSScheme',
    AFTER_RD_SCHEME_CREATE = 'afterCreate:RDScheme',
    AFTER_FD_SCHEME_CREATE = 'afterCreate:FDScheme',
    AFTER_MIS_SCHEME_CREATE = 'afterCreate:MisScheme',
    AFTER_SAVING_SCHEME_CREATE = 'afterCreate:SavingScheme',
    AFTER_CURRENT_SCHEME_CREATE = 'afterCreate:CurrentScheme',
    AFTER_LOAN_SCHEME_CREATE = 'afterCreate:LoanScheme',

    BEFORE_TRANSACTION_BRANCH_CLOSING = 'New_beforeTransaction:Closing:closing',
    BRANCH_CLOSING = 'execute:closing:Closing',

    BRANCH_CURRENT_DAILY_CLOSING = 'execute:Closing:CurrentDailyClosing',
    BRANCH_DDS_DAILY_CLOSING = 'execute:DDSDailyClosing:Closing',
    BRANCH_FD_DAILY_CLOSING = 'execute:FDDailyClosing:Closing',
    BRANCH_LOAN_DAILY_CLOSING = 'execute:LoanDailyClosing:Closing',
    BRANCH_MIS_DAILY_CLOSING = 'execute:MISDailyClosing:Closing',
    BRANCH_RD_DAILY_CLOSING = 'execute:RDDailyClosing:Closing',
    BRANCH_SAVING_DAILY_CLOSING = 'execute:SavingDailyClosing:Closing',
    BRANCH_DEFAULT_DAILY_CLOSING = 'execute:DefaultDailyClosing:Closing',

    BRANCH_DDS_MONTHLY_CLOSING = 'execute:DDSMonthlyClosing:Closing',
    BRANCH_FD_MONTHLY_CLOSING = 'execute:FDMonthlyClosing:Closing',
    BRANCH_LOAN_MONTHLY_CLOSING = 'execute:LoanMonthlyClosing:Closing',
    BRANCH_MIS_MONTHLY_CLOSING = 'execute:MISMonthlyClosing:Closing',
    BRANCH_RD_MONTHLY_CLOSING = 'execute:RDMonthlyClosing:Closing',
    BRANCH_SAVING_MONTHLY_CLOSING = 'execute:SavingMonthlyClosing:Closing',
    BRANCH_DEFAULT_MONTHLY_CLOSING = 'execute:DefaultMonthlyClosing:Closing',

    BRANCH_MIS_Quarterly_CLOSING = 'execute:MISQuarterlyClosing:Closing',

    BRANCH_DDS_HALF_YEARLY_CLOSING = 'execute:DDSHalfYearlyClosing:Closing',
    BRANCH_FD_HALF_YEARLY_CLOSING = 'execute:FDHalfYearlyClosing:Closing',
    BRANCH_LOAN_HALF_YEARLY_CLOSING = 'execute:LoanHalfYearlyClosing:Closing',
    BRANCH_MIS_HALF_YEARLY_CLOSING = 'execute:MISHalfYearlyClosing:Closing',
    BRANCH_RD_HALF_YEARLY_CLOSING = 'execute:RDHalfYearlyClosing:Closing',
    BRANCH_SAVING_HALF_YEARLY_CLOSING = 'execute:SavingHalfYearlyClosing:Closing',
    BRANCH_DEFAULT_HALF_YEARLY_CLOSING = 'execute:DefaultHalfYearlyClosing:Closing',

    BRANCH_DDS_YEARLY_CLOSING = 'execute:DDSYearlyClosing:Closing',
    BRANCH_FD_YEARLY_CLOSING = 'execute:FDYearlyClosing:Closing',
    BRANCH_LOAN_YEARLY_CLOSING = 'execute:LoanYearlyClosing:Closing',
    BRANCH_MIS_YEARLY_CLOSING = 'execute:MISYearlyClosing:Closing',
    BRANCH_RD_YEARLY_CLOSING = 'execute:RDYearlyClosing:Closing',
    BRANCH_SAVING_YEARLY_CLOSING = 'execute:SavingYearlyClosing:Closing',
    BRANCH_DEFAULT_YEARLY_CLOSING = 'execute:DefaultYearlyClosing:Closing',

    BRANCH_GENERAL_DAILY_CLOSING = 'execute:GeneralDailyClosing:Closing',
    BRANCH_GENERAL_MONTHLY_CLOSING = 'execute:GeneralMonthlyClosing:Closing',
    BRANCH_GENERAL_HALF_YEARLY_CLOSING = 'execute:GeneralHalfYearlyClosing:Closing',
    BRANCH_GENERAL_YEARLY_CLOSING = 'execute:GeneralYearlyClosing:Closing',

    AFTER_SUPPLIER_CREATE = 'afterCreate:Supplier',
    AFTER_MEMORANDUM_TRANSACTION_CREATE = 'afterCreate:MemorandumTransaction',
}
