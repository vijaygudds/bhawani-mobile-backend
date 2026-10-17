ALTER TABLE accounts
ADD FULLTEXT INDEX idx_ft_accountnumber (AccountNumber);

ALTER TABLE members ADD FULLTEXT INDEX idx_ft_membername (name);

ALTER TABLE schemes ADD COLUMN is_system BOOLEAN DEFAULT false;

ALTER TABLE schemes
ADD COLUMN mis_interest_posting ENUM(
    'Monthly',
    'Quarterly',
    'Half-Yearly',
    'Yearly'
) DEFAULT NULL;

UPDATE schemes
SET
    mis_interest_posting = 'Monthly'
WHERE
    type = 'MIS';

UPDATE schemes
SET
    mis_interest_posting = 'Quarterly'
WHERE
    id IN (1588, 1598);

UPDATE `accounts`
SET
    `created_at` = '2011-02-05 11:23:25'
WHERE (`accounts`.`id` = 1);

UPDATE agents
JOIN accounts ON accounts.id = agents.account_id
SET
    agents.AccountNumber = accounts.AccountNumber;

-- RUN BLOCK
SET sql_mode = REPLACE ( @@sql_mode, 'NO_ZERO_DATE', '' );

-- Perform the update
UPDATE `accounts`
SET
    `LoanInsurranceDate` = NULL
WHERE
    `LoanInsurranceDate` = '0000-00-00 00:00:00';

UPDATE `accounts`
SET
    `LastCurrentInterestUpdatedAt` = NULL
WHERE
    `LastCurrentInterestUpdatedAt` = '0000-00-00 00:00:00';

UPDATE `accounts`
SET
    `bike_surrendered_on` = NULL
WHERE
    `bike_surrendered_on` = '0000-00-00 00:00:00';

UPDATE `accounts`
SET
    `legal_filing_date` = NULL
WHERE
    `legal_filing_date` = '0000-00-00 00:00:00';

UPDATE `transaction_row`
SET
    `created_at` = `updated_at`
WHERE
    `created_at` = '0000-00-00 00:00:00';

-- Re-enable NO_ZERO_DATE if it was previously set
SET sql_mode = CONCAT(@@sql_mode, ',NO_ZERO_DATE');

-- RUN BLOCK END

ALTER TABLE accounts ADD COLUMN scheme_json JSON;

ALTER TABLE accounts ADD COLUMN scheme_name VARCHAR(255);

ALTER TABLE accounts ADD COLUMN scheme_type VARCHAR(255);

ALTER TABLE accounts ADD COLUMN scheme_sub_type VARCHAR(255);

ALTER TABLE accounts ADD COLUMN maturity_date DATE NULL;

ALTER TABLE accounts_pending ADD COLUMN scheme_json JSON;

ALTER TABLE accounts_pending ADD COLUMN scheme_name VARCHAR(255);

ALTER TABLE accounts_pending ADD COLUMN scheme_type VARCHAR(255);

ALTER TABLE accounts_pending ADD COLUMN scheme_sub_type VARCHAR(255);

ALTER TABLE accounts_pending ADD COLUMN maturity_date DATE NULL;

UPDATE accounts a
JOIN schemes s ON a.scheme_id = s.id
SET
    a.maturity_date = CASE
        WHEN s.SchemeType = 'FixedAndMis' THEN DATE_ADD(
            DATE(a.created_at),
            INTERVAL s.MaturityPeriod DAY
        )
        ELSE DATE_ADD(
            DATE(a.created_at),
            INTERVAL s.MaturityPeriod MONTH
        )
    END
WHERE
    s.MaturityPeriod > 0;

CREATE INDEX `scheme_name` ON `accounts` (`scheme_name` ASC);

CREATE INDEX `scheme_type` ON `accounts` (`scheme_type` ASC);

CREATE INDEX `scheme_sub_type` ON `accounts` (`scheme_sub_type` ASC);

ALTER TABLE `closings`
ADD `closing` ENUM('OFF', 'AUTO', 'MANUAL') NOT NULL DEFAULT 'OFF';

ALTER TABLE `closings` ADD `dry_run` TINYINT NOT NULL DEFAULT 0;

/* Added New Field In scheme Tabl and update balance_sheet name  */
ALTER TABLE schemes ADD COLUMN balance_sheet_name VARCHAR(255);

UPDATE schemes
JOIN balance_sheet ON schemes.balance_sheet_id = balance_sheet.id
SET
    schemes.balance_sheet_name = balance_sheet.name
WHERE
    schemes.balance_sheet_id IS NOT NULL;

/*  */
ALTER TABLE `schemes`
ADD `effective_from` DATE NULL AFTER `pre_mature_interests`;

ALTER TABLE schemes
ADD COLUMN ReducingPreClosureInterestCal VARCHAR(255);

ALTER TABLE schemes
ADD COLUMN ReducingPreClosureInterestPercentage VARCHAR(255);
-- save default member id in branch itself
-- set a few schemes and default accounts is_system to avoid editing their name and a few other details
ALTER TABLE schemes ADD COLUMN timeOverChargeInPercent VARCHAR(255);

ALTER TABLE schemes
ADD COLUMN is_security TINYINT NOT NULL DEFAULT 0;

UPDATE accounts
JOIN schemes ON accounts.scheme_id = schemes.id
JOIN balance_sheet ON schemes.balance_sheet_id = balance_sheet.id
SET
    accounts.scheme_name = schemes.name,
    accounts.scheme_type = schemes.SchemeType,
    accounts.scheme_sub_type = schemes.type,
    accounts.scheme_json = JSON_OBJECT(
        'id',
        schemes.id,
        'name',
        schemes.name,
        'MinLimit',
        schemes.MinLimit,
        'MaxLimit',
        schemes.MaxLimit,
        'Interest',
        schemes.Interest,
        'InterestMode',
        schemes.InterestMode,
        'InterestRateMode',
        schemes.InterestRateMode,
        'AccountOpenningCommission',
        schemes.AccountOpenningCommission,
        'Commission',
        schemes.Commission,
        'ActiveStatus',
        schemes.ActiveStatus,
        'created_at',
        schemes.created_at,
        'updated_at',
        schemes.updated_at,
        'ProcessingFees',
        schemes.ProcessingFees,
        'balance_sheet_id',
        schemes.balance_sheet_id,
        'PostingMode',
        schemes.PostingMode,
        'PremiumMode',
        schemes.PremiumMode,
        'CreateDefaultAccount',
        schemes.CreateDefaultAccount,
        'SchemeType',
        schemes.SchemeType,
        'SchemeGroup',
        schemes.SchemeGroup,
        'InterestToAnotherAccount',
        schemes.InterestToAnotherAccount,
        'NumberOfPremiums',
        schemes.NumberOfPremiums,
        'MaturityPeriod',
        schemes.MaturityPeriod,
        'InterestToAnotherAccountPercent',
        schemes.InterestToAnotherAccountPercent,
        'isDepriciable',
        schemes.isDepriciable,
        'DepriciationPercentBeforeSep',
        schemes.DepriciationPercentBeforeSep,
        'DepriciationPercentAfterSep',
        schemes.DepriciationPercentAfterSep,
        'ProcessingFeesinPercent',
        schemes.ProcessingFeesinPercent,
        'published',
        schemes.published,
        'SchemePoints',
        schemes.SchemePoints,
        'AgentSponsorCommission',
        schemes.AgentSponsorCommission,
        'CollectorCommissionRate',
        schemes.CollectorCommissionRate,
        'ReducingOrFlatRate',
        schemes.ReducingOrFlatRate,
        'type',
        schemes.type,
        'CRPB',
        schemes.CRPB,
        'percent_loan_on_deposit',
        schemes.percent_loan_on_deposit,
        'no_loan_on_deposit_till',
        schemes.no_loan_on_deposit_till,
        'pre_mature_interests',
        schemes.pre_mature_interests,
        'valid_till',
        schemes.valid_till,
        'effective_from',
        schemes.effective_from,
        'mature_interests_for_uncomplete_product',
        schemes.mature_interests_for_uncomplete_product,
        'panelty',
        schemes.panelty,
        'panelty_grace',
        schemes.panelty_grace,
        'balance_sheet_name',
        schemes.balance_sheet_name,
        'balance_sheet_id',
        schemes.balance_sheet_id,
        'ReducingPreClosureInterestPercentage',
        schemes.ReducingPreClosureInterestPercentage,
        'ReducingPreClosureInterestCal',
        schemes.ReducingPreClosureInterestCal,
        'mis_interest_posting',
        schemes.mis_interest_posting,
        'timeOverChargeInPercent',
        schemes.timeOverChargeInPercent,
        'is_security',
        schemes.is_security
    )
WHERE
    accounts.scheme_id IS NOT NULL;

UPDATE transaction_row tr SET amountCr = 0 WHERE tr.amountCr IS NULL;

UPDATE transaction_row tr SET amountDr = 0 WHERE tr.amountDr IS NULL;

ALTER TABLE transaction_row
MODIFY COLUMN amountCr DOUBLE(20, 3) NOT NULL DEFAULT 0;

ALTER TABLE transaction_row
MODIFY COLUMN amountDr DOUBLE(20, 3) NOT NULL DEFAULT 0;

ALTER TABLE `transactions`
CHANGE COLUMN `is_sale_invoice` `is_sale_invoice` TINYINT NULL DEFAULT 0;

ALTER TABLE `transactions`
CHANGE COLUMN `is_invoice_cancel` `is_invoice_cancel` TINYINT NULL DEFAULT 0;

ALTER TABLE transaction_row ADD COLUMN scheme_name VARCHAR(255);

ALTER TABLE transaction_row ADD COLUMN scheme_type VARCHAR(255);

ALTER TABLE transaction_row ADD COLUMN scheme_sub_type VARCHAR(255);

UPDATE transaction_row tr
JOIN accounts ON tr.account_id = accounts.id
SET
    tr.scheme_name = accounts.scheme_name,
    tr.scheme_type = accounts.scheme_type,
    tr.scheme_sub_type = accounts.scheme_sub_type
WHERE
    tr.scheme_name IS NULL;

CREATE INDEX `scheme_name` ON `transaction_row` (`scheme_name` ASC);

CREATE INDEX `scheme_type` ON `transaction_row` (`scheme_type` ASC);

CREATE INDEX `scheme_sub_type` ON `transaction_row` (`scheme_sub_type` ASC);

-- UPDATE transaction_row tr
-- INNER JOIN (
--     SELECT
--         tr.id,
--         SUM(tr.amountCr) OVER (PARTITION BY tr.account_id ORDER BY tr.created_at) + acct.OpeningBalanceCr AS cumulativeCr,
--         SUM(tr.amountDr) OVER (PARTITION BY tr.account_id ORDER BY tr.created_at) + acct.OpeningBalanceDr AS cumulativeDr
--     FROM transaction_row tr
--     INNER JOIN accounts acct ON tr.account_id = acct.id
-- ) sub
-- ON tr.id = sub.id
-- SET tr.balanceCr = sub.cumulativeCr,
--     tr.balanceDr = sub.cumulativeDr

ALTER TABLE `stocknew_transactions`
ADD `from_staff_id` INT NULL DEFAULT '0' AFTER `created_at`,
ADD `to_staff_id` INT NULL DEFAULT '0' AFTER `from_staff_id`,
ADD `from_agent_id` INT NULL DEFAULT '0' AFTER `to_staff_id`,
ADD `to_agent_id` INT NULL DEFAULT '0' AFTER `from_agent_id`,
ADD `from_dealer_id` INT NULL DEFAULT '0' AFTER `to_agent_id`,
ADD `to_dealer_id` INT NULL DEFAULT '0' AFTER `from_dealer_id`,
ADD `from_supplier_id` INT NULL DEFAULT '0' AFTER `to_dealer_id`,
ADD `to_supplier_id` INT NULL DEFAULT '0' AFTER `from_supplier_id`;

-- Image Update

SET sql_mode = REPLACE ( @@sql_mode, 'NO_ZERO_DATE', '' );

UPDATE `members`
SET
    `MinorDOB` = NULL
WHERE
    `MinorDOB` = '0000-00-00 00:00:00';

UPDATE `members`
SET
    `DOB` = NULL
WHERE
    `DOB` = '0000-00-00 00:00:00';

SET sql_mode = CONCAT(@@sql_mode, ',NO_ZERO_DATE');

ALTER TABLE accounts ADD COLUMN sig_image VARCHAR(255);

ALTER TABLE accounts ADD COLUMN doc_image VARCHAR(255);

ALTER TABLE accounts_pending ADD COLUMN sig_image VARCHAR(255);

ALTER TABLE accounts_pending ADD COLUMN doc_image VARCHAR(255);

ALTER TABLE documents_submitted ADD COLUMN doc_image VARCHAR(255);

ALTER TABLE members ADD COLUMN doc_image VARCHAR(255);

ALTER TABLE member_documnets ADD COLUMN doc_image VARCHAR(255);

ALTER TABLE xbank_employees
CHANGE COLUMN employee_image_photo employee_image_photo VARCHAR(255) NULL;

ALTER TABLE xbank_employees
CHANGE COLUMN employee_image_signature employee_image_signature VARCHAR(255) NULL;

UPDATE accounts a
JOIN filestore_file f ON a.sig_image_id = f.id
SET
    a.sig_image = CONCAT(
        'production/uploads/',
        f.filename
    );

UPDATE accounts a
JOIN filestore_file f ON a.doc_image_id = f.id
SET
    a.doc_image = CONCAT(
        'production/uploads/',
        f.filename
    );

UPDATE accounts_pending a
JOIN filestore_file f ON a.sig_image_id = f.id
SET
    a.sig_image = CONCAT(
        'production/uploads/',
        f.filename
    );

UPDATE accounts_pending a
JOIN filestore_file f ON a.doc_image_id = f.id
SET
    a.doc_image = CONCAT(
        'production/uploads/',
        f.filename
    );

UPDATE documents_submitted a
JOIN filestore_file f ON a.doc_image_id = f.id
SET
    a.doc_image = CONCAT(
        'production/uploads/',
        f.filename
    );

UPDATE members a
JOIN filestore_file f ON a.doc_image_id = f.id
SET
    a.doc_image = CONCAT(
        'production/uploads/',
        f.filename
    );

UPDATE member_documnets a
JOIN filestore_file f ON a.doc_image_id = f.id
SET
    a.doc_image = CONCAT(
        'production/uploads/',
        f.filename
    );

UPDATE xbank_employees a
JOIN filestore_file f ON a.employee_image_photo_id = f.id
SET
    a.employee_image_photo = CONCAT(
        'production/uploads/',
        f.filename
    );

UPDATE xbank_employees a
JOIN filestore_file f ON a.employee_image_signature_id = f.id
SET
    a.employee_image_signature = CONCAT(
        'production/uploads/',
        f.filename
    );

-- ACL

CREATE TABLE `q_entity_actions` (
    `id` BIGINT UNSIGNED AUTO_INCREMENT NOT NULL,
    `BaseModel` VARCHAR(250) NULL,
    `Action` VARCHAR(250) NULL,
    CONSTRAINT `PRIMARY` PRIMARY KEY (`id`)
);

CREATE INDEX `BaseModelActionIndex` ON `q_entity_actions` (`BaseModel` ASC, `Action` ASC);

CREATE TABLE `q_roles` (
    `id` int(11) NOT NULL AUTO_INCREMENT,
    `name` varchar(255) NOT NULL,
    PRIMARY KEY (`id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

ALTER TABLE `q_roles` ADD COLUMN `permissions` JSON NULL;
-- 07-6-24
-- UPDATE q_roles
-- SET permission = {"menus":[],"routes":[]},
-- WHERE
--     name = 'admin';

CREATE TABLE `q_permissions` (
    `id` int(11) NOT NULL AUTO_INCREMENT,
    `entity_action_id` bigint UNSIGNED NOT NULL, -- Corrected datatype
    `role_id` int(11) NOT NULL,
    `status` tinyint(1) NOT NULL DEFAULT '0',
    `from_ips` varchar(255) DEFAULT NULL,
    PRIMARY KEY (`id`),
    KEY `entity_action_id_idx` (`entity_action_id`), -- Renamed for clarity
    KEY `role_id_idx` (`role_id`), -- Renamed for clarity
    CONSTRAINT `q_permissions_ibfk_1` FOREIGN KEY (`entity_action_id`) REFERENCES `q_entity_actions` (`id`),
    CONSTRAINT `q_permissions_ibfk_2` FOREIGN KEY (`role_id`) REFERENCES `q_roles` (`id`)
) ENGINE = InnoDB AUTO_INCREMENT = 2 DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

ALTER TABLE `accounts`
ADD `LoanInsurranceMonth` INT AS (MONTH(`LoanInsurranceDate`)) VIRTUAL,
ADD `LoanInsurranceYear` INT AS (YEAR(`LoanInsurranceDate`)) VIRTUAL;

ALTER TABLE `branches`
ADD `is_active` INT NOT NULL DEFAULT '0' AFTER `allow_login`;

ALTER TABLE `branches`
ADD `agreement_date` DATE NULL AFTER `is_active`,
ADD `agreement_tanure` DATE NULL AFTER `agreement_date`,
ADD `rent` INT(11) NULL DEFAULT '0' AFTER `agreement_tanure`,
ADD `security_deposit` INT(11) NULL DEFAULT '0' AFTER `rent`,
ADD `insurance_date` DATE NULL AFTER `security_deposit`,
ADD `insurance_tanure` DATE NULL AFTER `insurance_date`;

ALTER TABLE `content_files`
ADD `content` TEXT NULL AFTER `account_type`;

ALTER TABLE `members`
ADD `purpose` VARCHAR(255) NULL AFTER `doc_image`;

ALTER TABLE `members`
ADD `category` VARCHAR(255) NULL AFTER `purpose`;

-- 31 Jan

SET sql_mode = REPLACE ( @@sql_mode, 'NO_ZERO_DATE', '' );

UPDATE `premiums`
SET
    `PaidOn` = NULL
WHERE
    `PaidOn` = '0000-00-00 00:00:00';

SET sql_mode = CONCAT(@@sql_mode, ',NO_ZERO_DATE');

UPDATE premiums
SET
    Amount = REGEXP_REPLACE(Amount, '[^0-9.]+', '')
WHERE
    NOT REGEXP_LIKE(
        Amount,
        '^[-+]?[0-9]*\\.?[0-9]+$'
    );

-- ALTER TABLE `premiums` CHANGE COLUMN `Amount` `Amount` DECIMAL(10,2) NULL;

-- SET @@sql_mode = sys.list_drop(@@sql_mode, 'ONLY_FULL_GROUP_BY');

-- 1st feb 2024

CREATE INDEX `balance_sheet_id_index` ON `transaction_row` (`balance_sheet_id` ASC);

CREATE INDEX `created_at_index` ON `transaction_row` (`created_at` ASC);

ALTER TABLE `members`
ADD `PhoneNo1` INT(11) NULL AFTER `PhoneNos`,
ADD `PhoneNo2` INT(11) NULL AFTER `PhoneNo1`,
ADD `colony` VARCHAR(255) NULL AFTER `is_agent`,
ADD `village` VARCHAR(255) NULL AFTER `colony`,
ADD `post` VARCHAR(255) NULL AFTER `village`;

ALTER TABLE `members`
ADD `CurrentAddress_json` JSON NOT NULL AFTER `CurrentAddress`;

ALTER TABLE `members`
CHANGE `PhoneNo1` `PhoneNo1` VARCHAR(255) NULL DEFAULT NULL;

ALTER TABLE `members`
CHANGE `PhoneNo2` `PhoneNo2` VARCHAR(255) NULL DEFAULT NULL;

-- 5 feb

-- this takes approx 10 minutes
UPDATE transaction_row tr
JOIN accounts a ON tr.account_id = a.id
SET
    tr.branch_id = a.branch_id
WHERE
    tr.branch_id = 0;

ALTER TABLE accounts
ADD COLUMN SchemeGroup VARCHAR(255) AS (
    JSON_UNQUOTE(
        JSON_EXTRACT(scheme_json, '$.SchemeGroup')
    )
);

CREATE INDEX idx_scheme_group ON accounts (SchemeGroup);

-- some null ??? todo check
-- SELECT * FROM accounts where SchemeGroup is null;

ALTER TABLE `accounts_pending`
ADD `LoanInsurranceMonth` INT AS (MONTH(`LoanInsurranceDate`)) VIRTUAL,
ADD `LoanInsurranceYear` INT AS (YEAR(`LoanInsurranceDate`)) VIRTUAL;

ALTER TABLE accounts ADD COLUMN bank_ifsc VARCHAR(255);

ALTER TABLE accounts_pending ADD COLUMN bank_ifsc VARCHAR(255);

-- 26-2-24
ALTER TABLE stocknew_category
ADD COLUMN parent_cat_id INT(11) NOT NULL DEFAULT 0;

ALTER TABLE stocknew_transactiontemplate
ADD `add_qty_to_person` TINYINT NOT NULL DEFAULT 0;

CREATE TABLE scheme_history (
    id SERIAL PRIMARY KEY,
    scheme_id INTEGER,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    current_scheme_json JSON,
    old_scheme_json JSON,
    CONSTRAINT fk_scheme_history_scheme_id FOREIGN KEY (scheme_id) REFERENCES schemes (id)
);

ALTER TABLE `members`
ADD `email_ids` VARCHAR(255) NULL AFTER `PhoneNos`;

-- 27-2-24
-- this query will take time but only when no_loan_on_deposit_till transaction_row based rows removed
ALTER TABLE transaction_row
ADD CONSTRAINT fk_transaction_row_transactions_id FOREIGN KEY (transaction_id) REFERENCES transactions (id) ON DELETE RESTRICT;

ALTER TABLE share ADD `ActiveStatus` TINYINT NOT NULL DEFAULT 0;

ALTER TABLE share
ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE share_certificate
ADD `ActiveStatus` TINYINT NOT NULL DEFAULT 0;

ALTER TABLE share_certificate
ADD `current_member_id` INT NULL DEFAULT '0' AFTER `id`;
-- update current_member_id in share_certificate table according to share_certificate_id column from share tables.
UPDATE share_certificate sc
SET
    current_member_id = (
        SELECT s.current_member_id
        FROM share s
        WHERE
            s.share_certificate_id = sc.id
        LIMIT 1
    )
WHERE
    EXISTS (
        SELECT 1
        FROM share s
        WHERE
            s.share_certificate_id = sc.id
    );
-- update create_At in share table according to share_certificate_id column from share_certificate tables.
UPDATE share s
JOIN (
    SELECT id, (
            SELECT sc.created_at
            FROM share_certificate sc
            WHERE
                sc.id = s.share_certificate_id
            LIMIT 1
        ) AS created_at
    FROM share s
) AS temp ON s.id = temp.id
SET
    s.created_at = temp.created_at;

-- TODO: update transaction_type_id in rows from transactions where itself 0from_agent_id in rows

-- 12- march 24

UPDATE `transaction_types`
SET
    `name` = 'Default SM Deposit Entry'
WHERE (`transaction_types`.`id` = 38);

-- 13- march 24
INSERT INTO
    `transaction_types` (
        `id`,
        `name`,
        `FromAC`,
        `ToAC`,
        `Default_Narration`
    )
VALUES (
        NULL,
        'SHARE TRANSFER',
        NULL,
        NULL,
        ''
    );

INSERT INTO
    `transaction_types` (
        `id`,
        `name`,
        `FromAC`,
        `ToAC`,
        `Default_Narration`
    )
VALUES (
        NULL,
        'SHARE BUY BACK',
        NULL,
        NULL,
        ''
    );

ALTER TABLE transactions
ADD COLUMN transaction_reference VARCHAR(255);

ALTER TABLE transactions
ADD COLUMN transaction_reference_type VARCHAR(255);

ALTER TABLE transaction_row
ADD COLUMN transaction_reference_type VARCHAR(255);

ALTER TABLE transaction_row
ADD COLUMN transaction_reference VARCHAR(255);

-- 23-3-24
ALTER TABLE members ADD COLUMN photo_image VARCHAR(255);

-- 26-3-24
CREATE TABLE policy_and_circular (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255),
    is_policy BOOLEAN,
    is_circular BOOLEAN,
    policy_type VARCHAR(255),
    file VARCHAR(255)
);
-- -- 27-3-24
-- ALTER TABLE schemes
-- ADD COLUMN timeOverChargeInPercent VARCHAR(255);

CREATE TABLE branch_godown (
    id INT AUTO_INCREMENT PRIMARY KEY,
    address VARCHAR(255),
    rent INT,
    agreement_date DATETIME,
    agreement_tenure VARCHAR(50),
    paidIn VARCHAR(50),
    branch_id INT NOT NULL,
    FOREIGN KEY (branch_id) REFERENCES branches (id)
);
-- ALTER TABLE branches ADD COLUMN agreement_file VARCHAR(255);
-- ALTER TABLE branch_godown ADD COLUMN agreement_file VARCHAR(255);

ALTER TABLE `branches`
CHANGE `insurance_tanure` `insurance_tanure` VARCHAR(255) NULL DEFAULT NULL;

ALTER TABLE `branches`
CHANGE `agreement_tanure` `agreement_tanure` VARCHAR(255) NULL DEFAULT NULL;
-- 28-3-24
ALTER TABLE agents
ADD COLUMN isDepositAgent VARCHAR(255),
ADD COLUMN isRecoveryAgent VARCHAR(255),
ADD COLUMN isLoanAgent VARCHAR(255);
-- 29-3-24
ALTER TABLE dealers
ADD COLUMN agreement_valid_till DATETIME,
ADD COLUMN extra_info JSON;

UPDATE dealers SET extra_info = '{}' WHERE extra_info IS NULL;

-- 30-3-24
ALTER TABLE documents ADD `is_multiple` TINYINT NOT NULL DEFAULT 0;

CREATE TABLE config (
    id INT(11) PRIMARY KEY AUTO_INCREMENT,
    `config_key` VARCHAR(255) UNIQUE NOT NULL,
    `config_value` JSON NOT NULL
);

-- 31-3-24
ALTER TABLE mos
ADD COLUMN is_mo TINYINT NOT NULL DEFAULT 0,
ADD COLUMN is_ro TINYINT NOT NULL DEFAULT 0;

-- Update records where name contains 'RO' and is_active is true
UPDATE mos
SET
    is_ro = true
WHERE
    name LIKE '%RO%'
    AND is_active = true;

-- Update records where name doesn't contain 'RO' and is_active is true
UPDATE mos
SET
    is_mo = true
WHERE
    name NOT LIKE '%RO%'
    AND is_active = true;

-- 01-04-24
-- ALTER TABLE `accounts_pending` CHANGE `bike_surrendered_on` `bike_surrendered_on` TINYINT NULL DEFAULT NULL;
ALTER TABLE accounts
MODIFY COLUMN bike_surrendered_on DATE DEFAULT NULL;

/* default ACCOUNT TYPES  */
INSERT INTO
    config (config_key, config_value)
VALUES (
        'ACCOUNT_TYPE',
        '[{"label": "Two Wheeler Loan", "value": "Two Wheeler Loan"}, {"label": "Auto Loan", "value": "Auto Loan"}, {"label": "Personal Loan", "value": "Personal Loan"}, {"label": "Loan Against Deposit", "value": "Loan Against Deposit"}, {"label": "Home Loan", "value": "Home Loan"}, {"label": "Mortgage Loan", "value": "Mortgage Loan"}, {"label": "Agriculture Loan", "value": "Agriculture Loan"}, {"label": "Education Loan", "value": "Education Loan"}, {"label": "Gold Loan", "value": "Gold Loan"}, {"label": "Other", "value": "Other"}]'
    );

/* default GST Types  */

INSERT INTO
    config (config_key, config_value)
VALUES (
        'GST_TYPES',
        '[{"label": "GST 18 %", "value": 18}, {"label": "IGST 18 %", "value": 18}, {"label": "GST 28 %", "value": 28}, {"label": "IGST 28 %", "value": 28}, {"label": "GST 12 %", "value": 12}, {"label": "IGST 12 %", "value": 12}, {"label": "GST 5 %", "value": 5}, {"label": "IGST 5 %", "value": 5}, {"label": "GST 6 %", "value": 6}, {"label": "IGST 6 %", "value": 6}]'
    );

/* default LOCK RESION  */
INSERT INTO
    config (config_key, config_value)
VALUES (
        'LOCK_RESION',
        '[{"label": "GIFT","value": "GIFT"},{"label": "Financial Irregularities","value": "Financial Irregularities"},{"label": "Legal Case","value": "Legal Case"},{"label": "NOC Hold","value": "NOC Hold"},{"label": "InOperative","value": "InOperative"},{"label": "Dont Followup","value": "Dont Followup"},{"label": "Advance Cheque","value": "Advance Cheque"},{"label": "Death","value": "Death"}]'
    );
/* default MEMORANDUM_TRANSACTION  */
INSERT INTO
    config (config_key, config_value)
VALUES (
        'MEMORANDUM_TRANSACTION',
        '[{"label": "NACH Registration Fees Charge Received", "value": "nach_registration_fees_charge_received"}, {"label": "NACH Transaction File Canceling Charge Received", "value": "nach_transaction_file_canceling_charge_received"}, {"label": "Society Notice Charge Received", "value": "society_notice_sent"}, {"label": "Visit Charge", "value": "visit_charge"}, {"label": "Legal Notice Charge Received", "value": "legal_notice_sent"}, {"label": "Vechicle Godown Rent Received", "value": "godowncharge_debited"}, {"label": "Legal Notice Sent For Bike Auction Charge Received", "value": "legal_notice_sent_for_bike_auction"}, {"label": "Final Recovery Notice Charge Received", "value": "final_recovery_notice_sent"}, {"label": "Cheque Return Charge Received", "value": "cheque_returned"}, {"label": "Cheque Return Notice Charge Received", "value": "notice_sent_after_cheque_returned"}, {"label": "LEGAL CASE SUBMIT CHARGE RECEIVED", "value": "legal_expenses_received"}, {"label": "NOC Handling Charge", "value": "noc_handling_charge_received"}, {"label": "Insurance Processing Fees", "value": "insurance_processing_fees"}, {"label": "File Cancel Charge Received", "value": "file_cancel_charge"}, {"label": "PRINTING & STATIONERY Charge Received", "value": "staff_stationary_charge_received"}, {"label": "GST OTHER CHARGE RECEIVED", "value": "gst_other_charge"}
        , {"label": "RC NON SUBMISSION CHARGE", "value": "RC_NON_SUBMISSION_CHARGE"}
        , {"label": "PenaltyAmountReceived", "value": "PenaltyAccountAmountDeposit"}
        ]'
    );

INSERT INTO
    config (config_key, config_value)
VALUES (
        'MEMORANDUM_TRANSACTION_ROWS',
        '[{"label": "Visit Charge", "value": "visit_charge"}, {"label": "LEGAL NOTICE CHARGE RECEIVED", "value": "legal_notice_sent"}, {"label": "CHEQUE RETURN CHARGES RECEIVED", "value": "cheque_returned"}, {"label": "VECHICLE GODOWN RENT RECEIVED", "value": "godowncharge_debited"}, {"label": "LEGAL EXPENSES RECEIVED", "value": "legal_expenses_received"}, {"label": "LEGAL NOTICE SENT FOR BIKE AUCTION CHARGE RECEIVED", "value": "legal_notice_sent_for_bike_auction"}, {"label": "FINAL RECOVERY NOTICE CHARGE RECEIVED", "value": "final_recovery_notice_sent"}, {"label": "CHEQUE RETURN NOTICE CHARGE RECEIVED", "value": "notice_sent_after_cheque_returned"}, {"label": "SOCIETY NOTICE CHARGE RECEIVED", "value": "society_notice_sent"}, {"label": "INSURANCE PROCESSING FEES", "value": "insurance_processing_fees"}, {"label": "NACH REGISTRATION FEES CHARGE RECEIVED", "value": "nach_registration_fees_charge_received"}, {"label": "NACH TRANSACTION FILE CANCELING CHARGE RECEIVED", "value": "nach_transaction_file_canceling_charge_received"}, {"label": "NOC HANDLING CHARGE", "value": "noc_handling_charge_received"}, {"label": "FILE CANCEL CHARGE RECEIVED", "value": "file_cancel_charge"}, {"label": "PRINTING & STATIONERY CHARGE RECEIVED", "value": "staff_stationary_charge_received"}, {"label": "GST OTHER CHARGE RECEIVED", "value": "gst_other_charge"}, {"label": "RC NON SUBMISSION CHARGE", "value": "RC_NON_SUBMISSION_CHARGE"}, {"label": "PenaltyAmountReceived", "value": "PenaltyAccountAmountDeposit"}]'
    );
-- INSERT INTO
--     config (config_key, config_value)
-- VALUES (
--         'Default_Type',
--         '[
--         {"label": "P&L INCOME", "value": "P&L_INCOME"},
--         {"label": "P&L EXPENSES", "value": "P&L_EXPENSES"},
--         {"label": "Deposits-Liabilities", "value": "Deposits_Liabilities"},
--         {"label": "Capital Account", "value": "Capital_Account"},
--         {"label": "Suspense Account", "value": "Suspense_Account"},
--         {"label": "Current Liabilities", "value": "Current_Liabilities"},
--         {"label": "Current Assets", "value": "Current_Assets"},
--         {"label": "Fixed Assets", "value": "Fixed_Assets"}
--         ]'
--     );
INSERT INTO
    config (config_key, config_value)
VALUES (
        'PAndLGroups',
        '[
        {"label": "Cash Account", "value": "Cash Account"},
        {"label": "Interest Paid On Deposit", "value": "Interest Paid On Deposit"},
        {"label": "DIRECT INCOME", "value": "DIRECT INCOME"},
        {"label": "PRE MATURE INTEREST RECEIVED", "value": "PRE MATURE INTEREST RECEIVED"},
        {"label": "SavingAndCurrent", "value": "SavingAndCurrent"},
        {"label": "TDS", "value": "TDS"},
        {"label": "DISCOUNT PAID", "value": "DISCOUNT PAID"},
        {"label": "LEGAL EXPENSES", "value": "LEGAL EXPENSES"},
        {"label": "Indirect Income", "value": "Indirect Income"},
        {"label": "LEGAL EXPENSES RECEIVED", "value": "LEGAL EXPENSES RECEIVED"},
        {"label": "VISIT CHARGES", "value": "VISIT CHARGES"},
        {"label": "MISCELLANEOUS income", "value": "MISCELLANEOUS income"},
        {"label": "CHEQUE BOOK CHARGE RECEIVED", "value": "CHEQUE BOOK CHARGE RECEIVED"},
        {"label": "BANK INTEREST RECEIVED", "value": "BANK INTEREST RECEIVED"},
        {"label": "Duties Taxes", "value": "Duties Taxes"},
        {"label": "Loan", "value": "Loan"},
        {"label": "Interest Received On Loan", "value": "Interest Received On Loan"},
        {"label": "Processing Fee Received On Loan", "value": "Processing Fee Received On Loan"},
        {"label": "Penalty Due To Late Payment On Loan", "value": "Penalty Due To Late Payment On Loan"},
        {"label": "For Close Account On Loan", "value": "For Close Account On Loan"},
        {"label": "Penal Interest Received On Loan", "value": "Penal Interest Received On Loan"},
        {"label": "Bank Accounts", "value": "Bank Accounts"},
        {"label": "P and M_Wrong", "value": "P and M_Wrong"},
        {"label": "FixedAndMis", "value": "FixedAndMis"},
        {"label": "DDS", "value": "DDS"},
        {"label": "Commission Paid On Deposit", "value": "Commission Paid On Deposit"},
        {"label": "Recurring", "value": "Recurring"},
        {"label": "Interest Payable On Deposit", "value": "Interest Payable On Deposit"},
        {"label": "CC", "value": "CC"},
        {"label": "Interest Received on CC", "value": "Interest Received on CC"},
        {"label": "Processing Fee Received On CC", "value": "Processing Fee Received On CC"},
        {"label": "FORCLOSE CHARGE RECEIVED", "value": "FORCLOSE CHARGE RECEIVED"},
        {"label": "Computer & Printer", "value": "Computer & Printer"},
        {"label": "Furniture & Fix", "value": "Furniture & Fix"},
        {"label": "Plant & Machionary", "value": "Plant & Machionary"},
        {"label": "Branch & Divisions", "value": "Branch & Divisions"},
        {"label": "PRINTING & STATIONARY CHARGE PAID", "value": "PRINTING & STATIONARY CHARGE PAID"},
        {"label": "Deposit-Assest", "value": "Deposit-Assest"},
        {"label": "CONVEYANCE EXPENSES", "value": "CONVEYANCE EXPENSES"},
        {"label": "OFFICE EXP", "value": "OFFICE EXP"},
        {"label": "DEPRECIATION EXP.", "value": "DEPRECIATION EXP."},
        {"label": "TRANSPORTATION & FUEL EXPENSES", "value": "TRANSPORTATION & FUEL EXPENSES"},
        {"label": "POSTAGE & TELEPHONE EXP", "value": "POSTAGE & TELEPHONE EXP"},
        {"label": "Share Capital", "value": "Share Capital"},
        {"label": "Sundry Debtor", "value": "Sundry Debtor"},
        {"label": "Suspence Account", "value": "Suspence Account"},
        {"label": "Secured(Loan)", "value": "Secured(Loan)"},
        {"label": "Reserve Surpuls", "value": "Reserve Surpuls"},
        {"label": "PRINTING & STATIONERY EXP", "value": "PRINTING & STATIONERY EXP"},
        {"label": "REPAIR & MAINTENANCE", "value": "REPAIR & MAINTENANCE"},
        {"label": "STAFF CHARGES", "value": "STAFF CHARGES"},
        {"label": "BANK CHARGES EXP", "value": "BANK CHARGES EXP"},
        {"label": "INTEREST PAID ON FD", "value": "INTEREST PAID ON FD"},
        {"label": "SALARY & ALLOWANCES", "value": "SALARY & ALLOWANCES"},
        {"label": "RENT", "value": "RENT"},
        {"label": "LEGAL AND PROFESSION FEES", "value": "LEGAL AND PROFESSION FEES"},
        {"label": "INSURANCE EXP", "value": "INSURANCE EXP"},
        {"label": "RENT PAID", "value": "RENT PAID"},
        {"label": "STATIONERY CHARGE RECEIVED", "value": "STATIONERY CHARGE RECEIVED"},
        {"label": "ADVERTISEMENT EXPENSE PAID", "value": "ADVERTISEMENT EXPENSE PAID"},
        {"label": "FUEL EXPENSES", "value": "FUEL EXPENSES"},
        {"label": "INTEREST PAID ON LOAN", "value": "INTEREST PAID ON LOAN"},
        {"label": "CHEQUE RETURN CHARGE RECEIVED", "value": "CHEQUE RETURN CHARGE RECEIVED"},
        {"label": "STAFF WELFARE", "value": "STAFF WELFARE"},
        {"label": "AUDIT FEES EXP", "value": "AUDIT FEES EXP"},
        {"label": "INSURANCE EXP.", "value": "INSURANCE EXP."},
        {"label": "ELECTRICITY & WATER EXPENSES", "value": "ELECTRICITY & WATER EXPENSES"},
        {"label": "REPAIR & MAINTAINCE", "value": "REPAIR & MAINTAINCE"},
        {"label": "SOFTWARE UPDATION & AMC", "value": "SOFTWARE UPDATION & AMC"},
        {"label": "COMMISSION PAID ON FD", "value": "COMMISSION PAID ON FD"},
        {"label": "Provision", "value": "Provision"},
        {"label": "VEHICLE EXPENSES", "value": "VEHICLE EXPENSES"},
        {"label": "GODOWN CHARGE RECEIVED", "value": "GODOWN CHARGE RECEIVED"},
        {"label": "FILE CANCEL CHARGE", "value": "FILE CANCEL CHARGE"},
        {"label": "CONVEYANCE CHARGE RECEIVED", "value": "CONVEYANCE CHARGE RECEIVED"},
        {"label": "MEETING EXP", "value": "MEETING EXP"},
        {"label": "Indirect Expenses", "value": "Indirect Expenses"},
        {"label": "PF CONTRIBUTION", "value": "PF CONTRIBUTION"},
        {"label": "CONSULTANCY EXPENSES", "value": "CONSULTANCY EXPENSES"},
        {"label": "PF ADMINISTRATIVE CHARGES", "value": "PF ADMINISTRATIVE CHARGES"},
        {"label": "Collection Charges Paid On Deposit", "value": "Collection Charges Paid On Deposit"},
        {"label": "POSTAGE & TELEPHONE CHARGE RECEIVED", "value": "POSTAGE & TELEPHONE CHARGE RECEIVED"},
        {"label": "PENAL INTEREST", "value": "PENAL INTEREST"},
        {"label": "Commission Payable Paid On Deposit", "value": "Commission Payable Paid On Deposit"},
        {"label": "INTEREST PAID FOR TDS", "value": "INTEREST PAID FOR TDS"},
        {"label": "NOC HANDLING CHARGES", "value": "NOC HANDLING CHARGES"},
        {"label": "INTEREST RECEIVED ON V.L", "value": "INTEREST RECEIVED ON V.L"},
        {"label": "FILE CHARGE RECEIVED ON V.L", "value": "FILE CHARGE RECEIVED ON V.L"},
        {"label": "FILE CHARGE RECEIVED ON SHRI SAI V.L", "value": "FILE CHARGE RECEIVED ON SHRI SAI V.L"},
        {"label": "PENALTY RECEIVED ON V.L", "value": "PENALTY RECEIVED ON V.L"},
        {"label": "FORCLOSED RECEIVED ON V.L", "value": "FORCLOSED RECEIVED ON V.L"},
        {"label": "stock in hand", "value": "stock in hand"},
        {"label": "Fixed Assets", "value": "Fixed Assets"},
        {"label": "COMMISSION PAID ON SB", "value": "COMMISSION PAID ON SB"},
        {"label": "Current Liabilities", "value": "Current Liabilities"},
        {"label": "Pre Interest Received On Loan", "value": "Pre Interest Received On Loan"},
        {"label": "TIME OVER INTEREST RECEIVED", "value": "TIME OVER INTEREST RECEIVED"},
        {"label": "PRE INTEREST RECEIVED", "value": "PRE INTEREST RECEIVED"},
        {"label": "F.D. Assets", "value": "F.D. Assets"},
        {"label": "PENALTY RECEIVED ON V.L", "value": "PENALTY RECEIVED ON V.L"},
        {"label": "Bank OD", "value": "Bank OD"},
        {"label": "INTEREST PAID ON OD", "value": "INTEREST PAID ON OD"},
        {"label": "MISCELLANEOUS EXPENSES", "value": "MISCELLANEOUS EXPENSES"},
        {"label": "PENALTY RECEIVED ON CC", "value": "PENALTY RECEIVED ON CC"},
        {"label": "FORCLOSED RECEIVED ON CC", "value": "FORCLOSED RECEIVED ON CC"},
        {"label": "Default", "value": "Default"},
        {"label": "GIFT & PROMOTIONS", "value": "GIFT & PROMOTIONS"},
        {"label": "COMMISSION & BROKERAGE EXPENSES", "value": "COMMISSION & BROKERAGE EXPENSES"},
        {"label": "TDS Refundable", "value": "TDS Refundable"},
        {"label": "Time Over Charge On Loan", "value": "Time Over Charge On Loan"},
        {"label": "Conveyence Charge Received On Loan", "value": "Conveyence Charge Received On Loan"},
        {"label": "Rent Charge Received On Loan", "value": "Rent Charge Received On Loan"},
        {"label": "Legal Charge Received On Loan", "value": "Legal Charge Received On Loan"},
        {"label": "Renewal Charges Received On CC", "value": "Renewal Charges Received On CC"},
        {"label": "CC Overdue Charges Received On CC", "value": "CC Overdue Charges Received On CC"},
        {"label": "Minimum Balance Charge Received On Saving and Current", "value": "Minimum Balance Charge Received On Saving and Current"},
        {"label": "ChequeBook Charge Received On Saving and Current", "value": "ChequeBook Charge Received On Saving and Current"},
        {"label": "Statement Charge Received On Saving and Current", "value": "Statement Charge Received On Saving and Current"},
        {"label": "PF EXPENSES", "value": "PF EXPENSES"},
        {"label": "NPA PROVISION (BAD DEBTS)", "value": "NPA PROVISION (BAD DEBTS)"},
        {"label": "Admission Fees Received", "value": "Admission Fees Received"},
        {"label": "Direct Expenses", "value": "Direct Expenses"},
        {"label": "Sundry Creditor", "value": "Sundry Creditor"},
        {"label": "DEPOSIT(ASSEST)", "value": "DEPOSIT(ASSEST)"},
        {"label": "LOSS ON FIXED ASSETS", "value": "LOSS ON FIXED ASSETS"},
        {"label": "INTEREST RECEIVED ON INCOME TAX REFUND", "value": "INTEREST RECEIVED ON INCOME TAX REFUND"},
        {"label": "NACH CHARGE RECEIVED", "value": "NACH CHARGE RECEIVED"},
        {"label": "Loan Advance(Assets)", "value": "Loan Advance(Assets)"},
        {"label": "VL FILE CHARGE RECEIVED", "value": "VL FILE CHARGE RECEIVED"},
        {"label": "Loan(Liabilities)", "value": "Loan(Liabilities)"},
        {"label": "INSURANCE PROCESSING FEES", "value": "INSURANCE PROCESSING FEES"},
        {"label": "INTEREST ON SERVICES", "value": "INTEREST ON SERVICES"},
        {"label": "Time Over Interest On Loan", "value": "Time Over Interest On Loan"},
        {"label": "NPA RECOVERY", "value": "NPA RECOVERY"},
        {"label": "CURRENT ASSETS", "value": "CURRENT ASSETS"},
        {"label": "DUTIES & TAXES", "value": "DUTIES & TAXES"},
        {"label": "DISALLOWED GST INPUT EXP.", "value": "DISALLOWED GST INPUT EXP."},
        {"label": "OFFICE EQUIPMENT", "value": "OFFICE EQUIPMENT"},
        {"label": "ESI CONTRIBUTION", "value": "ESI CONTRIBUTION"},
        {"label": "PF", "value": "PF"},
        {"label": "ESI", "value": "ESI"},
        {"label": "INSURANCE", "value": "INSURANCE"},
        {"label": "Computer & Printer", "value": "Computer & Printer"},
        {"label": "Plant & Machionary", "value": "Plant & Machionary"},
        {"label": "BAD DEBTS A/C", "value": "BAD DEBTS A/C"},
        {"label": "ELECTION EXPENSES", "value": "ELECTION EXPENSES"},
        {"label": "TDS EXPENSES", "value": "TDS EXPENSES"},
        {"label": "SUNDRY CREDITOR", "value": "SUNDRY CREDITOR"},
        {"label": "LOAN DISBURSEMENT", "value": "LOAN DISBURSEMENT"},
        {"label": "VISIT EXPENSES", "value": "VISIT EXPENSES"},
        {"label": "Loan Advance(Assets)", "value": "Loan Advance(Assets)"},
        {"label": "DEALER PROVISION", "value": "DEALER PROVISION"},
        {"label": "GRATUITY FUND", "value": "GRATUITY FUND"},
        {"label": "Sundry Debtor", "value": "Sundry Debtor"},
        {"label": "SOCIETY SHOP AND COMMERCIAL REGISTRATION", "value": "SOCIETY SHOP AND COMMERCIAL REGISTRATION"},
        {"label": "VEHICLE REGISTRATION", "value": "VEHICLE REGISTRATION"},
        {"label": "COMMERCIAL TAXES", "value": "COMMERCIAL TAXES"},
        {"label": "EMPLOYEE SECURITY", "value": "EMPLOYEE SECURITY"},
        {"label": "RC NON SUBMISSION CHARGES", "value": "RC NON SUBMISSION CHARGES"},
        {"label": "REGISTRATION PROCESSING FEES", "value": "REGISTRATION PROCESSING FEES"},
        {"label": "LEGAL BIKE AUCTION", "value": "LEGAL BIKE AUCTION"},
        {"label": "OTHER LIABILITIES", "value": "OTHER LIABILITIES"},
        {"label": "F.D. Assets", "value": "F.D. Assets"},
        {"label": "GRATUITY ADMINISTRATIVE CHARGES", "value": "GRATUITY ADMINISTRATIVE CHARGES"},
        {"label": "GRATUITY INTEREST RECEIVED", "value": "GRATUITY INTEREST RECEIVED"},
        {"label": "OTHER CHARGES RECEIVED", "value": "OTHER CHARGES RECEIVED"},
        {"label": "SCRAP & OTHER SALE", "value": "SCRAP & OTHER SALE"},
        {"label": "COMMISSION PAID ON LOAN", "value": "COMMISSION PAID ON LOAN"},
        {"label": "LOAN DISBURSEMENT", "value": "LOAN DISBURSEMENT"},
        {"label": "BUSINESS PROMOTION EXPENSES", "value": "BUSINESS PROMOTION EXPENSES"},
        {"label": "LOSS BY THEFT", "value": "LOSS BY THEFT"},
        {"label": "Furniture & Fix", "value": "Furniture & Fix"},
        {"label": "BUILDING", "value": "BUILDING"},
        {"label": "DEALER PROVISION", "value": "DEALER PROVISION"},
        {"label": "GRATUITY EXPENSES", "value": "GRATUITY EXPENSES"},
        {"label": "RESERVE SURPLUS", "value": "RESERVE SURPLUS"},
        {"label": "BAD DEBTS RECOVER", "value": "BAD DEBTS RECOVER"}
        ]'
    );

-- 3-4-2024
-- UPDATE accounts a
-- SET a.maturity_date =
--     CASE
--         WHEN JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.MaturityPeriod')) IS NOT NULL THEN
--             CASE
--                 WHEN JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.SchemeType')) = 'FixedAndMis' THEN
--                     DATE_ADD(DATE(a.created_at), INTERVAL JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.MaturityPeriod')) DAY)
--                 ELSE
--                     DATE_ADD(DATE(a.created_at), INTERVAL JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.MaturityPeriod')) MONTH)
--             END
--     END
-- WHERE JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.MaturityPeriod')) IS NOT NULL
-- AND JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.SchemeType')) NOT IN ('Default', 'SavingAndCurrent')
-- AND a.maturity_date IS NULL;

ALTER TABLE members ADD COLUMN MarkDeath TINYINT NOT NULL DEFAULT 0;

-- 06-04-24 update transaction_type_id in transaction_row from transaction
-- SELECT tr.amountCr FROM transaction_row tr WHERE tr.account_id = 42082 AND tr.transaction_type_id = 30 ORDER BY tr.id ASC LIMIT 1;

UPDATE transaction_row tr
JOIN transactions t ON tr.transaction_id = t.id
SET
    tr.transaction_type_id = t.transaction_type_id;
-- WHERE
--     tr.transaction_type_id = 0;

-- 10 apil 2024
CREATE INDEX `index_account_type` ON `accounts` (`account_type` ASC);

CREATE INDEX `index_active_status` ON `accounts` (`ActiveStatus` ASC);

-- 12-4-24
-- SELECT *
-- FROM `schemes`
-- WHERE
--     `id` IN (1422, 273, 272)
-- ORDER BY `created_at` DESC;

UPDATE accounts
JOIN schemes ON accounts.scheme_id = schemes.id
JOIN balance_sheet ON schemes.balance_sheet_id = balance_sheet.id
SET
    accounts.scheme_name = schemes.name,
    accounts.scheme_type = schemes.SchemeType,
    accounts.scheme_sub_type = schemes.type,
    accounts.scheme_json = JSON_OBJECT(
        'id',
        schemes.id,
        'name',
        schemes.name,
        'MinLimit',
        schemes.MinLimit,
        'MaxLimit',
        schemes.MaxLimit,
        'Interest',
        schemes.Interest,
        'InterestMode',
        schemes.InterestMode,
        'InterestRateMode',
        schemes.InterestRateMode,
        'AccountOpenningCommission',
        schemes.AccountOpenningCommission,
        'Commission',
        schemes.Commission,
        'ActiveStatus',
        schemes.ActiveStatus,
        'created_at',
        schemes.created_at,
        'updated_at',
        schemes.updated_at,
        'ProcessingFees',
        schemes.ProcessingFees,
        'balance_sheet_id',
        schemes.balance_sheet_id,
        'PostingMode',
        schemes.PostingMode,
        'PremiumMode',
        schemes.PremiumMode,
        'CreateDefaultAccount',
        schemes.CreateDefaultAccount,
        'SchemeType',
        schemes.SchemeType,
        'SchemeGroup',
        schemes.SchemeGroup,
        'InterestToAnotherAccount',
        schemes.InterestToAnotherAccount,
        'NumberOfPremiums',
        schemes.NumberOfPremiums,
        'MaturityPeriod',
        schemes.MaturityPeriod,
        'InterestToAnotherAccountPercent',
        schemes.InterestToAnotherAccountPercent,
        'isDepriciable',
        schemes.isDepriciable,
        'DepriciationPercentBeforeSep',
        schemes.DepriciationPercentBeforeSep,
        'DepriciationPercentAfterSep',
        schemes.DepriciationPercentAfterSep,
        'ProcessingFeesinPercent',
        schemes.ProcessingFeesinPercent,
        'published',
        schemes.published,
        'SchemePoints',
        schemes.SchemePoints,
        'AgentSponsorCommission',
        schemes.AgentSponsorCommission,
        'CollectorCommissionRate',
        schemes.CollectorCommissionRate,
        'ReducingOrFlatRate',
        schemes.ReducingOrFlatRate,
        'type',
        schemes.type,
        'CRPB',
        schemes.CRPB,
        'percent_loan_on_deposit',
        schemes.percent_loan_on_deposit,
        'no_loan_on_deposit_till',
        schemes.no_loan_on_deposit_till,
        'pre_mature_interests',
        schemes.pre_mature_interests,
        'valid_till',
        schemes.valid_till,
        'effective_from',
        schemes.effective_from,
        'mature_interests_for_uncomplete_product',
        schemes.mature_interests_for_uncomplete_product,
        'panelty',
        schemes.panelty,
        'panelty_grace',
        schemes.panelty_grace,
        'balance_sheet_name',
        schemes.balance_sheet_name,
        'balance_sheet_id',
        schemes.balance_sheet_id,
        'ReducingPreClosureInterestPercentage',
        schemes.ReducingPreClosureInterestPercentage,
        'ReducingPreClosureInterestCal',
        schemes.ReducingPreClosureInterestCal,
        'mis_interest_posting',
        schemes.mis_interest_posting,
        'timeOverChargeInPercent',
        schemes.timeOverChargeInPercent,
        'is_security',
        1
    )
WHERE
    accounts.scheme_id IN (1422, 273, 272);

-- 27-04-2024
ALTER TABLE agent_tds
ADD COLUMN gst DECIMAL(10, 2) DEFAULT 0 NOT NULL,
ADD COLUMN account_id INT,
ADD COLUMN remark VARCHAR(255) DEFAULT NULL;

-- 01 -may -2024
ALTER table transactions ADD COLUMN `uuid` VARCHAR(255) NULL;

ALTER table transaction_row ADD COLUMN `uuid` VARCHAR(255) NULL;

-- 3-5-24
SET sql_mode = REPLACE ( @@sql_mode, 'NO_ZERO_DATE', '' );

ALTER TABLE `noclog`
MODIFY COLUMN `return_received_by_id` INT NULL,
MODIFY COLUMN `noc_letter_received_on` DATETIME NULL,
MODIFY COLUMN `send_at` DATETIME NULL,
MODIFY COLUMN `send_narration` TEXT NULL,
MODIFY COLUMN `received_at` DATETIME NULL,
MODIFY COLUMN `received_narration` TEXT NULL,
MODIFY COLUMN `is_dispatch_to_customer` BOOLEAN NULL,
MODIFY COLUMN `dispatch_narration` TEXT NULL,
MODIFY COLUMN `dispatch_at` DATETIME NULL,
MODIFY COLUMN `is_return` BOOLEAN NULL,
MODIFY COLUMN `return_at` DATETIME NULL,
MODIFY COLUMN `return_received_narration` TEXT NULL,
MODIFY COLUMN `dispatch_by_id` INT NULL,
MODIFY COLUMN `return_narration` TEXT NULL,
MODIFY COLUMN `return_by_id` INT NULL,
MODIFY COLUMN `is_noc_not_made` BOOLEAN NULL,
MODIFY COLUMN `noc_not_made_due_to` TEXT NULL,
MODIFY COLUMN `is_noc_hold` BOOLEAN NULL,
MODIFY COLUMN `noc_hold_due_to` TEXT NULL;

UPDATE `noclog`
SET
    `return_at` = NULL
WHERE
    `return_at` = '0000-00-00 00:00:00';

SET sql_mode = CONCAT(@@sql_mode, ',NO_ZERO_DATE');

ALTER table mo_account_association
ADD COLUMN `type` VARCHAR(255) NULL;

-- 4-5-24
ALTER TABLE noclog
ADD COLUMN is_return_received TINYINT NOT NULL DEFAULT 0;

-- 06-5-24
ALTER TABLE agent_tds ADD COLUMN member_id INT NOT NULL DEFAULT 0;

ALTER TABLE agent_tds
ADD COLUMN related_branch_id INT NOT NULL DEFAULT 0;

ALTER TABLE agent_tds
ADD COLUMN saving_branch_id INT NOT NULL DEFAULT 0;

-- update member_id field value according to agent_id
UPDATE agent_tds AS td
INNER JOIN agents AS ag ON td.agent_id = ag.id
SET
    td.member_id = ag.member_id;

UPDATE agent_tds AS td
INNER JOIN agents AS ag ON td.agent_id = ag.id
SET
    td.account_id = ag.account_id;

UPDATE agent_tds AS td
INNER JOIN accounts AS a ON td.account_id = a.id
SET
    td.saving_branch_id = a.branch_id
WHERE
    td.agent_id IS NOT NULL
    AND td.created_at BETWEEN '2024-04-01' AND '2024-11-19 23:59:59';

UPDATE agent_tds AS td
INNER JOIN accounts AS a ON td.related_account_id = a.id
SET
    td.related_branch_id = a.branch_id;

-- SELECT SUM(total_commission) AS total_commission_sum FROM agent_tds WHERE member_id = 10011 AND created_at >= '2023-04-01' AND created_at < '2024-03-31';

-- 07-05-24 create table for transactions edit or remove related accounts data
CREATE TABLE transaction_request (
    id SERIAL PRIMARY KEY,
    transaction_id INTEGER,
    staff_id INTEGER,
    executed_by_id INTEGER,
    voucher_no DECIMAL(20, 3),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    status VARCHAR(255),
    reason VARCHAR(255),
    request_type VARCHAR(255),
    uuid VARCHAR(255)
);

CREATE INDEX `uuid_index` ON `transactions` (`uuid` ASC);

CREATE INDEX `uuid_index` ON `transaction_row` (`uuid` ASC);

ALTER table telecaller_account_history ADD COLUMN `emi` INT NULL;

ALTER TABLE `branches`
ADD `branch_establishment_date` DATE NULL AFTER `is_active`;

-- 25-5-24
ALTER TABLE accounts_pending Drop COLUMN bike_surrendered_on;

ALTER TABLE accounts_pending Drop COLUMN legal_filing_date;

ALTER TABLE accounts_pending
Add COLUMN legal_filing_date Date DEFAULT NULL;

ALTER TABLE accounts_pending
Add COLUMN bike_surrendered_on Date DEFAULT NULL;

-- 03-6-24
ALTER TABLE `staffs` ADD `q_role_id` INT NULL DEFAULT '0';
-- 28-05-24
UPDATE staffs
SET password = '123',
role = 'admin'
WHERE
    is_active = true;

-- 04-6-24

-- 13-06-24
UPDATE members
SET
    CurrentAddress_Json = '{"current_colony":"","current_village":"","current_post":"","current_tehsil":"","current_district":"","current_city":"","current_landmark":"","current_pin_code":""}'
    -- WHERE
    --     CurrentAddress_Json IS NULL;
    -- 14-06-24

CREATE TABLE account_legal_info (
    id INT AUTO_INCREMENT PRIMARY KEY,
    account_id INT UNIQUE,
    court_name VARCHAR(255),
    court_place VARCHAR(255),
    policeStation VARCHAR(255),
    owner_bank_district VARCHAR(255),
    guarantor_bank_district VARCHAR(255),
    owner_cheque_no VARCHAR(255),
    guarantor_cheque_no VARCHAR(255),
    society_bank_name VARCHAR(255),
    society_bank_branch VARCHAR(255),
    cheque_return_reason VARCHAR(255),
    notice_receiving_date VARCHAR(255),
    FOREIGN KEY (account_id) REFERENCES accounts (id) -- assuming 'accounts' is the referenced table
);

-- 17-06-2024
ALTER TABLE members ADD COLUMN defaulter_status VARCHAR(255);

-- 18-06-24
CREATE TABLE items_stock (
    id INT AUTO_INCREMENT PRIMARY KEY,
    item_id INT NOT NULL DEFAULT 0,
    category_id INT NOT NULL DEFAULT 0,
    branch_id INT NOT NULL DEFAULT 0,
    container_id INT NOT NULL DEFAULT 0,
    container_row_id INT NOT NULL DEFAULT 0,
    staff_id INT NOT NULL DEFAULT 0,
    agent_id INT NOT NULL DEFAULT 0,
    dealer_id INT NOT NULL DEFAULT 0,
    supplier_id INT NOT NULL DEFAULT 0,
    qty INT NOT NULL DEFAULT 0
);

-- 28-06-24
ALTER TABLE staffs ADD COLUMN permitted_branches JSON;

-- 3 july 2024
UPDATE branches b
SET
    next_voucher_no = (
        SELECT IFNULL(
                CEIL(MAX(t.voucher_no)) + 1, 1
            )
        FROM transactions t
        WHERE
            t.branch_id = b.id
            AND t.created_at >= '2024-04-01'
    );

ALTER TABLE transaction_row
CHANGE COLUMN voucher_no voucher_no DECIMAL(11, 3) NULL;

CREATE INDEX idx_branch_date ON transactions (branch_id, created_at);

ALTER TABLE account_legal_info
ADD COLUMN `owner_bankOrBranch` TEXT NULL,
ADD COLUMN `guarantor_bankOrBranch` TEXT NULL,
ADD COLUMN `case_authorize_person` TEXT NULL,
ADD COLUMN `cheque_bounce_notice_delivered_date` DATE NULL;

-- ALTER TABLE account_legal_info
-- CHANGE cheque_bounce_notice_delivered_date cheque_bounce_notice_delivered_date DATE NULL;
-- ALTER TABLE account_legal_info CHANGE count_place court_place varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL;
-- ALTER TABLE account_legal_info CHANGE count_name court_name varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL;
-- UPDATE `q_permissions` SET `role_id`='3' WHERE role_id = 21
-- UPDATE `q_permissions` SET `role_id`='2' WHERE role_id = 20
-- UPDATE `q_permissions` SET `role_id`='4' WHERE role_id = 22
-- UPDATE `q_permissions` SET `role_id`='5' WHERE role_id = 23;
-- UPDATE `q_permissions` SET `role_id`='6' WHERE role_id = 24;
-- UPDATE `q_permissions` SET `role_id`='7' WHERE role_id = 25;
-- UPDATE `q_permissions` SET `role_id`='8' WHERE role_id = 26;
-- UPDATE `q_permissions` SET `role_id`='9' WHERE role_id = 27;
-- UPDATE `q_permissions` SET `role_id`='10' WHERE role_id = 28;
-- UPDATE `q_permissions` SET `role_id`='11' WHERE role_id = 29;
-- UPDATE `q_permissions` SET `role_id`='12' WHERE role_id = 30;
-- UPDATE `q_permissions` SET `role_id`='13' WHERE role_id = 31;
-- UPDATE `q_permissions` SET `role_id`='14' WHERE role_id = 32;
-- UPDATE `q_permissions` SET `role_id`='15' WHERE role_id = 33;
-- UPDATE `q_permissions` SET `role_id`='16' WHERE role_id = 34;
-- UPDATE `q_permissions` SET `role_id`='17' WHERE role_id = 35;
-- UPDATE `q_permissions` SET `role_id`='18' WHERE role_id = 36;
-- UPDATE `q_permissions` SET `role_id`='19' WHERE role_id = 37;
-- 14 July
UPDATE accounts
SET
    CurrentBalanceCr = 0
WHERE
    CurrentBalanceCr IS NULL;

UPDATE accounts
SET
    CurrentBalanceDr = 0
WHERE
    CurrentBalanceDr IS NULL;

ALTER TABLE accounts
MODIFY COLUMN CurrentBalanceCr DECIMAL(20, 3) NOT NULL DEFAULT 0,
MODIFY COLUMN CurrentBalanceDr DECIMAL(20, 3) NOT NULL DEFAULT 0;

-- LOAD DATA INFILE '/var/lib/mysql-files/staffs.csv'
-- INTO TABLE staffs
-- FIELDS TERMINATED BY ','
-- ENCLOSED BY '"'
-- LINES TERMINATED BY '\n'
-- IGNORE 1 ROWS
-- (@dummy, @username, @branch_id, @dummy, @name, @father_name, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @password, @mother_name, @is_active, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @dummy, @q_role_id, @dummy)
-- SET
-- 	id = NULL,
--     username = NULLIF(@username, ''),
--     branch_id = NULLIF(@branch_id, ''),
--     name = NULLIF(@name, ''),
--     father_name = NULLIF(@father_name, ''),
--     password = NULLIF(@password, ''),
--     mother_name = NULLIF(@mother_name, ''),
--     is_active = CASE
--                     WHEN @is_active = '1' THEN 1
--                     WHEN @is_active = '0' THEN 0
--                     ELSE NULL
--                 END,
--     q_role_id = NULLIF(@q_role_id, '');

UPDATE `balance_sheet`
SET
    `show_sub` = 'PAndLGroup'
WHERE (`balance_sheet`.`id` = 4);

UPDATE `balance_sheet`
SET
    `show_sub` = 'PAndLGroup'
WHERE (`balance_sheet`.`id` = 5);

ALTER TABLE transaction_request
ADD COLUMN related_request VARCHAR(255);

ALTER TABLE `agent_tds`
CHANGE COLUMN `remark` `remark` TEXT(1000) NULL;

ALTER TABLE xbank_employees ADD COLUMN relation VARCHAR(255);

ALTER TABLE xbank_employees ADD COLUMN AdharNumber VARCHAR(255);

ALTER TABLE xbank_employees ADD COLUMN remark TEXT NULL;

-- SELECT
--     a.AccountNumber,
--     SUM(t.amountCr) AS total_amountCr,
--     (SELECT MAX(p.Amount)
--      FROM premiums p
--      WHERE p.account_id = a.id) AS Premium_amount,
--     (SELECT COUNT(*)
--      FROM premiums p
--      WHERE p.account_id = a.id) AS Premium_count
-- FROM
--     transaction_row t
-- JOIN
--     accounts a ON t.account_id = a.id
-- JOIN
--     transactions tt ON t.transaction_id = tt.id
-- WHERE
--     a.account_type IN ('DDS', 'Recurring')
--     AND a.ActiveStatus = true
--     AND a.MaturedStatus = false
--     AND tt.transaction_type_id IN (10, 20)
--     AND t.created_at <= CURDATE()
-- GROUP BY
--     a.AccountNumber;

-- WITH RankedPremiums AS (
--     SELECT
--         account_id,
--         id AS premium_id,
--         DueDate,
--         Amount,
--         ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY id) AS premium_number
--     FROM premiums
-- )
-- SELECT DISTINCT
--     a.AccountNumber AS account_number,
--     a.ActiveStatus,
--     rp.DueDate,
--     rp.premium_number,
--     a.scheme_json->"$.Interest" AS Interest,
--     a.scheme_json->"$.ReducingOrFlatRate" AS ReducingOrFlatRate,
--     a.scheme_json->"$.NumberOfPremiums" AS NumberOfPremiums,
--     a.Amount AS LoanAmount,
--     a.account_type,
--     CONCAT(b.Code, ' ', 'Interest Received On', ' ', a.scheme_name) AS interest_account,
--     ROUND(
--         CASE
--             WHEN a.scheme_json->"$.ReducingOrFlatRate" = 'Reducing' THEN
--                 (a.Amount * (a.scheme_json->"$.Interest" / 100) *
--                 (POWER(1 + (a.scheme_json->"$.Interest" / 100 / 12), a.scheme_json->"$.NumberOfPremiums") - 1)) /
--                 (12 * (POWER(1 + (a.scheme_json->"$.Interest" / 100 / 12), a.scheme_json->"$.NumberOfPremiums") - 1))
--             WHEN a.account_type = 'Loan Against Deposit' THEN
--                 (a.Amount * a.scheme_json->"$.Interest" * (a.scheme_json->"$.NumberOfPremiums")) / 1200 / a.scheme_json->"$.NumberOfPremiums"
--             WHEN a.scheme_json->"$.ReducingOrFlatRate" = 'Flat' THEN
--                 (a.Amount * a.scheme_json->"$.Interest" * (a.scheme_json->"$.NumberOfPremiums" + 1)) / 1200 / a.scheme_json->"$.NumberOfPremiums"
--             ELSE 0
--         END
--     , 2) AS calculated_interest,
--     CASE
--         WHEN a.extra_info->"$.penalty" != 'null' AND CAST(a.extra_info->"$.penalty" AS DECIMAL(10, 2)) > 0 THEN
--             ROUND(rp.Amount * CAST(a.extra_info->"$.penalty" AS DECIMAL(10, 2)) / 100)
--         WHEN a.scheme_json->"$.panelty" != 'null' AND CAST(a.scheme_json->"$.panelty" AS DECIMAL(10, 2)) > 0 THEN
--             ROUND(rp.Amount * CAST(a.scheme_json->"$.panelty" AS DECIMAL(10, 2)) / 100)
--         ELSE
--             LEAST(IFNULL(d.loan_panelty_per_day, 0) * 30, 300)
--     END AS new_panelty_charged
-- FROM accounts a
-- JOIN RankedPremiums rp ON a.id = rp.account_id
-- LEFT JOIN dealers d ON a.dealer_id = d.id
-- LEFT JOIN branches b ON a.branch_id = b.id
-- WHERE a.scheme_type = 'Loan'
--   AND a.ActiveStatus = 1
--   AND a.is_in_arbitration = FALSE
--   AND a.is_in_legal = FALSE
--   AND rp.DueDate BETWEEN DATE_SUB(CURDATE(), INTERVAL 7 DAY) AND CURDATE()
--   AND NOT EXISTS (
--     SELECT 1
--     FROM transaction_row tr
--     WHERE tr.account_id = a.id
--       AND tr.transaction_type_id = 28
--       AND tr.created_at BETWEEN DATE_SUB(CURDATE(), INTERVAL 7 DAY) AND CURDATE()
--   );

/* this query is according to tr row cr dr balance update accounts CurrentBalance CR or DR important query */
-- Create a temporary table with the summed amounts
-- CREATE TEMPORARY TABLE temp_account_balances AS
-- SELECT
--     account_id,
--     SUM(amountCr) as totalCr,
--     SUM(amountDr) as totalDr
-- FROM transaction_row
-- GROUP BY account_id;

-- -- Create an index on the temporary table for faster joining
-- CREATE INDEX idx_temp_account_id ON temp_account_balances (account_id);

-- -- Update the accounts table
-- UPDATE accounts a
-- JOIN temp_account_balances t ON a.id = t.account_id
-- SET
--     a.CurrentBalanceCr = t.totalCr,
--     a.CurrentBalanceDr = t.totalDr;

-- -- Drop the temporary table
-- DROP TEMPORARY TABLE temp_account_balances;

-- SET GLOBAL sql_mode=(SELECT REPLACE(@@sql_mode,'ONLY_FULL_GROUP_BY',''));

ALTER TABLE transactions ADD COLUMN receipt_image VARCHAR(255);

UPDATE transaction_row tr
JOIN transactions t ON tr.transaction_id = t.id
SET
    tr.reference_account_id = t.reference_id
WHERE
    tr.reference_account_id is null;

CREATE TABLE transaction_gst_inward (
    id INT NOT NULL AUTO_INCREMENT,
    transaction_type_id INT,
    transaction_id INT,
    transaction_row_id INT,
    account_id INT,
    supplier_id INT,
    taxable_amount DECIMAL(20, 3) DEFAULT 0,
    cgst DECIMAL(20, 3) DEFAULT 0,
    sgst DECIMAL(20, 3) DEFAULT 0,
    igst DECIMAL(20, 3) DEFAULT 0,
    total_gst DECIMAL(20, 3) DEFAULT 0,
    total_amount DECIMAL(20, 3) DEFAULT 0,
    transaction_created_at DATETIME,
    branch_id INT,
    scheme_id INT,
    balance_sheet_id INT,
    invoice_no INT,
    Narration TEXT,
    status VARCHAR(10),
    tax_rate VARCHAR(10),
    created_at DATETIME,
    updated_at DATETIME,
    allow_date DATETIME,
    PRIMARY KEY (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- WITH CTE AS (
--     SELECT
--         t.id,
--         ROW_NUMBER() OVER (ORDER BY t.created_at ASC, t.id ASC) AS row_num
--     FROM transactions t
--     WHERE t.id > 3783163 AND t.branch_id = 28
-- )
-- UPDATE transactions t
-- JOIN CTE ON t.id = CTE.id
-- JOIN transaction_row tr ON tr.transaction_id = t.id
-- SET t.voucher_no = 2480 + CTE.row_num - 1,
--     tr.voucher_no = 2480 + CTE.row_num - 1
-- WHERE t.branch_id = 28;
-- WITH CTE AS (
--     SELECT
--         t.id,
--         ROW_NUMBER() OVER (ORDER BY t.created_at ASC, t.id ASC) AS row_num
--     FROM transactions t
--     WHERE t.branch_id = 26
--       AND t.created_at >= '2026-04-01 00:00:00'
-- )
-- UPDATE transactions t
-- JOIN CTE ON t.id = CTE.id
-- JOIN transaction_row tr ON tr.transaction_id = t.id
-- SET t.voucher_no = CTE.row_num,
--     tr.voucher_no = CTE.row_num
-- WHERE t.branch_id = 26
--   AND t.created_at >= '2026-04-01 00:00:00';

ALTER TABLE `accounts`
CHANGE `MinorNomineeParentName` `MinorNomineeParentName` VARCHAR(255) CHARACTER SET latin1 COLLATE latin1_swedish_ci NULL DEFAULT NULL;

SET sql_mode = REPLACE ( @@sql_mode, 'NO_ZERO_DATE', '' );

ALTER TABLE transactions MODIFY COLUMN invoice_no VARCHAR(50);

SET sql_mode = CONCAT(@@sql_mode, ',NO_ZERO_DATE');

ALTER TABLE `accounts`
ADD `approved_by_id` INT NOT NULL DEFAULT '0' AFTER `staff_id`;

ALTER TABLE accounts_pending
ADD `approved_by_id` INT NOT NULL DEFAULT '0' AFTER `staff_id`;

ALTER TABLE accounts ADD COLUMN inactive_date DATE DEFAULT NULL;

ALTER TABLE accounts_pending
ADD COLUMN inactive_date DATE DEFAULT NULL;

/* Share cetificate and share  create according to sm balance query */
-- Step 1: Create share certificates (this remains the same)
INSERT INTO
    share_certificate (
        current_member_id,
        status,
        created_at,
        ActiveStatus
    )
SELECT a.member_id, 'Issue', CURRENT_DATE(), true
FROM accounts a
WHERE
    a.account_type = 'SM'
    AND (
        a.CurrentBalanceCr + a.openingBalanceCr - a.CurrentBalanceDr - a.openingBalanceDr
    ) > 0;

-- Step 2: Create a temporary table to store certificate data
-- INSERT INTO share_certificate (current_member_id, status, created_at, ActiveStatus)
-- SELECT
--     a.member_id,
--     'Issued',
--     CURRENT_DATE(),
--     true
-- FROM
--     accounts a
-- WHERE
--     a.account_type = 'SM'
--     AND (a.CurrentBalanceCr + a.openingBalanceCr - a.CurrentBalanceDr - a.openingBalanceDr) > 0;

-- -- Step 2: Create a temporary table to store certificate data
-- CREATE TEMPORARY TABLE temp_certificate_data AS
-- SELECT
--     sc.id AS certificate_id,
--     a.member_id,
--     FLOOR((a.CurrentBalanceCr + a.openingBalanceCr - a.CurrentBalanceDr - a.openingBalanceDr) / 100) AS share_count
-- FROM
--     share_certificate sc
-- JOIN
--     accounts a ON sc.current_member_id = a.member_id
-- WHERE
--     a.account_type = 'SM'
--     AND (a.CurrentBalanceCr + a.openingBalanceCr - a.CurrentBalanceDr - a.openingBalanceDr) > 0;

-- -- Step 3: Create shares for each certificate with continuous numbering
-- SET @row_number = 0;

-- -- Dynamically generate the required number of rows based on the share count
-- INSERT INTO share (current_member_id, no, status, buyback_locking_months, transfer_locking_months, share_certificate_id, ActiveStatus, created_at)
-- SELECT
--     tcd.member_id,
--     @row_number := @row_number + 1 AS no,
--     'Issued',
--     36,
--     36,
--     tcd.certificate_id,
--     true,
--     CURRENT_DATE()
-- FROM
--     temp_certificate_data tcd
-- JOIN
--     (SELECT @row := @row + 1 AS n
--      FROM (SELECT 0 UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) t1,
--           (SELECT 0 UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) t2,
--           (SELECT 0 UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) t3,
--           (SELECT 0 UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9) t4,
--           (SELECT @row := 0) r
--     ) numbers
-- ON numbers.n <= tcd.share_count
-- ORDER BY
--     tcd.certificate_id, numbers.n;

-- -- Step 4: Drop the temporary table
-- DROP TEMPORARY TABLE temp_certificate_data;

ALTER TABLE `mo_account_association`
CHANGE `from_date` `from_date` DATE NULL DEFAULT NULL;

ALTER TABLE `mo_account_association`
CHANGE `_to_date` `_to_date` DATE NULL DEFAULT NULL;

-- 09-10-2024
ALTER TABLE accounts ADD COLUMN locking_type VARCHAR(255);

ALTER TABLE accounts_pending ADD COLUMN locking_type VARCHAR(255);

ALTER TABLE `transaction_request`
ADD `transaction_json` LONGTEXT NULL AFTER `related_request`;

-- 19-10-2024
ALTER TABLE agent_tds ADD COLUMN `tds_for` VARCHAR(255) NULL;

-- ALTER TABLE `mo_account_association`
-- CHANGE `from_date` `from_date` DATE NULL DEFAULT NULL;

-- ALTER TABLE `mo_account_association`
-- CHANGE `_to_date` `_to_date` DATE NULL DEFAULT NULL;

ALTER TABLE documents_submitted
ADD `submitted_by_id` INT NOT NULL DEFAULT '0';

ALTER TABLE content_files ADD COLUMN `sub_type` VARCHAR(255) NULL;

-- 25-12-2024
ALTER TABLE `account_legal_info`
ADD `amount` DECIMAL NOT NULL AFTER `cheque_bounce_notice_delivered_date`;

-- 31-12-2024
UPDATE `transaction_types`
SET
    `name` = 'SHARE BUY BACK / TRANSFER'
WHERE
    `transaction_types`.`id` = 90;

ALTER TABLE `accounts`
ADD `shareCertificateNo` INT NULL AFTER `locking_type`;

ALTER TABLE `accounts_pending`
ADD `shareCertificateNo` INT NULL AFTER `locking_type`;

-- ye query aese account ko lati hai jinka kou bhi tr record nhi hai

SELECT a.*
FROM accounts a
WHERE
    NOT EXISTS (
        SELECT 1
        FROM transaction_row tr
        WHERE
            tr.account_id = a.id
    )
    AND a.SchemeGroup = 'Share Capital'
ORDER BY `a`.`OpeningBalanceCr` DESC

ALTER TABLE `noclog`
ADD `return_received_at` DATETIME NULL AFTER `is_return_received`;

/* ye bahut kam ka hai  */
-- // modelOptions['where']['return_received_at'] = {
--         //   // $lte: '$dispatch_at$',
--         //   $lte: { col: 'dispatch_at' },
--         // };

-- SELECT t.id, t.invoice_no, ROW_NUMBER() OVER (ORDER BY t.created_at ASC, t.id ASC) AS row_num FROM transactions t WHERE t.id > 3850450 AND t.created_at BETWEEN '2024-12-01' AND '2025-01-08 23:59:59' AND t.is_sale_invoice = 1;
--
-- WITH CTE AS ( SELECT t.id, t.invoice_no, ROW_NUMBER() OVER (ORDER BY t.created_at ASC, t.id ASC) AS row_num FROM transactions t WHERE t.id > 3850450 AND t.created_at BETWEEN '2024-12-01' AND '2025-01-08 23:59:59' AND t.is_sale_invoice = 1 ) UPDATE transactions t JOIN CTE ON t.id = CTE.id SET t.invoice_no = 3196 + CTE.row_num;
-- SELECT t.id,t.transaction_id, t.invoice_no, ROW_NUMBER() OVER (ORDER BY t.created_at ASC, t.id ASC) AS row_num FROM transaction_gst_inward t WHERE t.transaction_id > 3850450 AND t.created_at BETWEEN '2024-12-01' AND '2025-01-08 23:59:59';

-- SELECT * FROM transaction_gst_inward WHERE status = 'Sale' AND created_at BETWEEN '2024-12-01' AND '2025-01-01 23:59:59' AND id > 1847;
-- UPDATE transaction_gst_inward SET invoice_no = invoice_no + 1 WHERE status = 'Sale' AND created_at BETWEEN '2024-12-01' AND '2025-01-10 23:59:59' AND id > 1847;

-- SELECT a.AccountNumber,a.created_at, a.ActiveStatus, a.MaturedStatus, a.maturity_date, p.DueDate AS LastDueDate FROM accounts a JOIN ( SELECT p.account_id, MAX(p.DueDate) AS MaxDueDate FROM premiums p GROUP BY p.account_id ) p_max ON a.id = p_max.account_id JOIN premiums p ON p.account_id = p_max.account_id AND p.DueDate = p_max.MaxDueDate WHERE a.ActiveStatus = 1 AND a.MaturedStatus = 0 AND p.DueDate = a.maturity_date;
-- UPDATE accounts a JOIN ( SELECT p.account_id, MAX(p.DueDate) AS MaxDueDate FROM premiums p GROUP BY p.account_id ) p_max ON a.id = p_max.account_id JOIN premiums p ON p.account_id = p_max.account_id AND p.DueDate = p_max.MaxDueDate SET a.maturity_date = DATE_ADD(a.maturity_date, INTERVAL 1 DAY) WHERE a.ActiveStatus = 1 AND a.MaturedStatus = 0 AND a.account_type = 'DDS' AND p.DueDate = a.maturity_date;

-- ye query sm ke balance or share ki rows ke according difference rows lati hai
/* SELECT 
s.current_member_id, 
a.member_id, 
a.AccountNumber, 
ROUND((a.CurrentBalanceCr + a.OpeningBalanceCr - a.CurrentBalanceDr + a.OpeningBalanceDr) / 100) AS SmBalance, 
COUNT(*) AS RowCount 
FROM 
accounts a 
INNER JOIN 
share s 
ON 
s.current_member_id = a.member_id 
WHERE 
a.account_type = 'SM' 
GROUP BY 
s.current_member_id, a.member_id, a.AccountNumber 
HAVING 
ROUND(SUM(a.CurrentBalanceCr + a.OpeningBalanceCr - a.CurrentBalanceDr + a.OpeningBalanceDr) / 100) <> 0 
AND 
COUNT(*) <> ROUND(SUM(a.CurrentBalanceCr + a.OpeningBalanceCr - a.CurrentBalanceDr + a.OpeningBalanceDr) / 100); */

/* Manully Update share certificate with share tables insert rows */
/* -- Start a transaction
START TRANSACTION;

-- Get the next name value for the share_certificate table
SET @next_name = (SELECT COALESCE(MAX(name), 0) + 1 FROM share_certificate);

-- Insert a new record into the share_certificate table
INSERT INTO share_certificate (current_member_id, name, status, created_at, submitted_at, ActiveStatus)
VALUES (
64912, 
@next_name, 
'Issued', 
NOW(), 
NOW(), 
1
);

-- Get the id of the newly created share_certificate record
SET @new_share_certificate_id = LAST_INSERT_ID();

-- Determine the next no value for the share table
SET @next_no = (SELECT COALESCE(MAX(no), 0) + 1 FROM share);

-- Insert multiple rows into the share table
INSERT INTO share (current_member_id, share_certificate_id, no, status, created_at, buyback_locking_months, transfer_locking_months, ActiveStatus)
VALUES 
(64912, @new_share_certificate_id, @next_no, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 1, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 2, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 3, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 4, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 5, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 6, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 7, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 8, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 9, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 10, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 11, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 12, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 13, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 14, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 15, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 16, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 17, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 18, 'Issued', NOW(), 36, 36, 1),
(64912, @new_share_certificate_id, @next_no + 19, 'Issued', NOW(), 36, 36, 1);

-- If everything is successful, commit the transaction
COMMIT;

-- Rollback in case of an error
ROLLBACK;
*/

-- Account Transaction receipt printed 05-02-25
ALTER TABLE `transactions`
ADD `ReceiptPrinted` TINYINT NOT NULL DEFAULT '0' AFTER `receipt_image`;

-- 15-02-25 legal info add new field
ALTER TABLE account_legal_info
ADD COLUMN legal_cheque_date DATE DEFAULT NULL;

ALTER TABLE members ADD COLUMN Form60FillingDate DATE DEFAULT NULL;

-- 19-03-25 transaction table new field receipt date
ALTER TABLE transactions Add COLUMN receipt_date Date DEFAULT NULL;

ALTER TABLE `transactions`
ADD `SaleInvoiceNo` INT NULL AFTER `invoice_no`;

UPDATE transactions
SET
    SaleInvoiceNo = CAST(invoice_no AS UNSIGNED)
WHERE
    is_sale_invoice = 1;

INSERT INTO
    `transaction_types` (
        `id`,
        `name`,
        `FromAC`,
        `ToAC`,
        `Default_Narration`
    )
VALUES (
        NULL,
        'InterestTransferMISToSavingAccount',
        'xxx',
        'yyy',
        ''
    );

ALTER TABLE xbank_employees
ADD COLUMN UAN_NO BIGINT DEFAULT NULL,
ADD COLUMN title VARCHAR(20) DEFAULT NULL;

/* this query show record  */
-- SELECT
--     tr.*,
--     a.AccountNumber,
--     a.branch_id AS account_branch_id,
--     tr.branch_id AS row_branch_id,
--     t.branch_id AS transaction_branch_id
-- FROM
--     transaction_row AS tr
-- JOIN
--     accounts AS a ON tr.account_id = a.id
--   JOIN  transactions AS t ON tr.transaction_id = t.id
-- WHERE
--     tr.branch_id IS NOT NULL
--     AND a.branch_id IS NOT NULL
--     AND tr.branch_id != a.branch_id;

-- ******** this query update tr.branch _id according to a.branch_id

--   UPDATE transaction_row tr
-- JOIN accounts a ON tr.account_id = a.id
-- SET tr.branch_id = a.branch_id
-- WHERE tr.branch_id IS NOT NULL
--   AND a.branch_id IS NOT NULL
--   AND tr.branch_id != a.branch_id;

/* this query run for update transaction table branch_id accoridng to tr join */

-- UPDATE transactions t
--     JOIN transaction_row tr ON tr.transaction_id = t.id
--     SET t.branch_id = tr.branch_id
-- WHERE
--     tr.branch_id IS NOT NULL
--     AND t.branch_id IS NOT NULL
--     AND t.branch_id != tr.branch_id;

/* 24-07-2025 Legal info Adde fields */
ALTER TABLE `account_legal_info`
ADD `owner_bank_account_number` VARCHAR(255) NOT NULL AFTER `legal_cheque_date`;

ALTER TABLE `account_legal_info`
ADD `gurantor_bank_account_number` VARCHAR(255) NOT NULL AFTER `owner_bank_account_number`;

ALTER TABLE `account_legal_info`
ADD `society_bank_account_number` VARCHAR(255) NOT NULL AFTER `gurantor_bank_account_number`;

----premium table update according to scheme_id and collector commision values
-- UPDATE premiums p
-- JOIN (
--     SELECT
--         p.id,
--         CASE
--             WHEN seq <= 11 THEN 3
--             ELSE 0
--         END AS new_value
--     FROM (
--         SELECT
--             p.id,
--             p.account_id,
--             ROW_NUMBER() OVER (PARTITION BY p.account_id ORDER BY p.DueDate ASC) AS seq
--         FROM premiums p
--         JOIN accounts a ON a.id = p.account_id
--         WHERE a.ActiveStatus = TRUE
--           AND a.scheme_id = 1602
--     ) AS p
-- ) AS x ON p.id = x.id
-- SET p.AgentCollectionChargesPercentage = x.new_value;

/* HR modules Databases update and created tables */
ALTER TABLE xbank_employees
ADD COLUMN ctc_salary DECIMAL(12, 2) DEFAULT 0 AFTER title,
ADD COLUMN pf_salary DECIMAL(12, 2) DEFAULT 0 AFTER ctc_salary;

/* Salary Input Table */
-- salary_input (staff manual entry)
CREATE TABLE IF NOT EXISTS xbank_employees_salary_input (
    id INT AUTO_INCREMENT PRIMARY KEY,
    emp_id INT NOT NULL,
    year INT NOT NULL,
    month TINYINT NOT NULL,
    total_days TINYINT DEFAULT 0, -- optional: month total days
    paid_days DECIMAL(5, 2) DEFAULT 0, -- final paid days (calculated)
    deduction DECIMAL(12, 2) DEFAULT 0, -- manual deductions entered by staff
    remark VARCHAR(255),
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY ux_salary_input (emp_id, year, month),
    FOREIGN KEY (emp_id) REFERENCES xbank_employees (id)
);

-- payroll_run (batch header)
CREATE TABLE IF NOT EXISTS xbank_employees_payroll_run (
    id INT AUTO_INCREMENT PRIMARY KEY,
    year INT NOT NULL,
    month TINYINT NOT NULL,
    generated_on TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    generated_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    status ENUM('Draft', 'Final') DEFAULT 'Draft',
    UNIQUE KEY ux_payroll_run (year, month)
);
-- salary_generated (final calculated results)
CREATE TABLE IF NOT EXISTS xbank_employees_salary_generated (
    id INT AUTO_INCREMENT PRIMARY KEY,
    payroll_id INT NOT NULL,
    emp_id INT NOT NULL,
    year INT NOT NULL,
    month TINYINT NOT NULL,
    paid_days DECIMAL(5, 2) DEFAULT 0,
    gross_salary DECIMAL(12, 2) DEFAULT 0,
    pf_wages DECIMAL(12, 2) DEFAULT 0,
    pf_amount DECIMAL(12, 2) DEFAULT 0,
    esi_wages DECIMAL(12, 2) DEFAULT 0,
    esi_amount DECIMAL(12, 2) DEFAULT 0,
    total_deduction DECIMAL(12, 2) DEFAULT 0,
    net_salary DECIMAL(12, 2) DEFAULT 0,
    slip_json JSON,
    ecr_json JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (payroll_id) REFERENCES xbank_employees_payroll_run (id),
    FOREIGN KEY (emp_id) REFERENCES xbank_employees (id),
    UNIQUE KEY ux_salary_generated_emp_month (emp_id, year, month)
);
-- employee_leave_balance (yearly leave balance)
CREATE TABLE IF NOT EXISTS xbank_employee_leave_balance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    emp_id INT NOT NULL,
    year INT NOT NULL,
    pl_balance DECIMAL(5, 2) DEFAULT 0,
    sl_balance DECIMAL(5, 2) DEFAULT 0,
    cl_balance DECIMAL(5, 2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY ux_leave_balance (emp_id, year),
    FOREIGN KEY (emp_id) REFERENCES xbank_employees (id)
);
-- employee_leave_request (apply / approve / reject)
CREATE TABLE IF NOT EXISTS xbank_employee_leave_request (
    id INT AUTO_INCREMENT PRIMARY KEY,
    emp_id INT NOT NULL,
    leave_type ENUM('PL', 'SL', 'CL', 'Absent') NOT NULL,
    from_date DATE NOT NULL,
    to_date DATE NOT NULL,
    total_days DECIMAL(5, 2) NOT NULL,
    reason VARCHAR(255),
    status ENUM(
        'Pending',
        'Approved',
        'Rejected'
    ) DEFAULT 'Pending',
    approved_by INT NULL,
    approved_on TIMESTAMP NULL,
    remarks VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    leave_doc VARCHAR(255),
    FOREIGN KEY (emp_id) REFERENCES xbank_employees (id)
);

ALTER TABLE xbank_employee_leave_request
ADD COLUMN `isApplicationPending` TINYINT NOT NULL DEFAULT 0,
ADD COLUMN leave_proof VARCHAR(255);

-- ALTER TABLE xbank_employee_leave_request
-- ADD COLUMN leave_doc VARCHAR(255);

-- ALTER TABLE xbank_employee_leave_balance
-- ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- employee_leave_entry (monthly aggregated approved leaves)
CREATE TABLE IF NOT EXISTS xbank_employee_leave_entry (
    id INT AUTO_INCREMENT PRIMARY KEY,
    emp_id INT NOT NULL,
    year INT NOT NULL,
    month TINYINT NOT NULL,
    pl_used DECIMAL(5, 2) DEFAULT 0,
    sl_used DECIMAL(5, 2) DEFAULT 0,
    cl_used DECIMAL(5, 2) DEFAULT 0,
    lop_days DECIMAL(5, 2) DEFAULT 0, -- loss of pay days
    remark VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY ux_leave_entry_emp_month (emp_id, year, month),
    FOREIGN KEY (emp_id) REFERENCES xbank_employees (id)
);

/* JOin staff to employee */
ALTER TABLE `xbank_employees`
ADD `staff_id` INT NOT NULL DEFAULT '0' AFTER `id`;

-- NOC LOG TABLE
ALTER TABLE noclog
ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN created_narration VARCHAR(255),
ADD COLUMN request_by_id INT NOT NULL DEFAULT '0' AFTER `id`,
ADD COLUMN dispatchNumber INT UNIQUE;

UPDATE `transaction_types`
SET
    `name` = 'PenaltyAmountRevert'
WHERE
    `transaction_types`.`id` = 43;

/* 01-01-2026 */
INSERT INTO
    `transaction_types` (
        `id`,
        `name`,
        `FromAC`,
        `ToAC`,
        `Default_Narration`
    )
VALUES (
        NULL,
        'TIMEOVER INTEREST',
        NULL,
        NULL,
        ''
    ),
    (
        NULL,
        'PRECLOSER INTEREST',
        NULL,
        NULL,
        ''
    ),
    (
        NULL,
        'OTHER AMOUNT',
        NULL,
        NULL,
        ''
    );

INSERT INTO
    `transaction_types` (
        `id`,
        `name`,
        `FromAC`,
        `ToAC`,
        `Default_Narration`
    )
VALUES (
        NULL,
        'DISCOUNT',
        NULL,
        NULL,
        ''
    );

ALTER TABLE xbank_employees
ADD COLUMN is_givenNOC TINYINT NOT NULL DEFAULT 0,
ADD COLUMN nocGivenDate DATE DEFAULT NULL,
ADD COLUMN is_givenSecurityAmount TINYINT NOT NULL DEFAULT 0,
ADD COLUMN SecurityAmountGivenDate DATE DEFAULT NULL;

/* 01-09-2026 */
INSERT INTO
    `transaction_types` (
        `id`,
        `name`,
        `FromAC`,
        `ToAC`,
        `Default_Narration`
    )
VALUES (
        NULL,
        'PenalInterestAmountDebit',
        NULL,
        NULL,
        ''
    ),
    (
        NULL,
        'PenalInterestAmountReceived',
        NULL,
        NULL,
        ''
    );

/* 02-09-2026 Loan legal account after given into legal penalty charge in memorandum trasnaction  */

/* procedure  start*/
DROP PROCEDURE `InsertPenalInterestOnLegalProcessAccounts`;

CREATE DEFINER=`root`@`localhost` PROCEDURE `InsertPenalInterestOnLegalProcessAccounts`(IN `p_on_date` DATE, IN `p_staff_id` INT) NOT DETERMINISTIC CONTAINS SQL SQL SECURITY DEFINER BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE v_premium_id INT;
    DECLARE v_account_id INT;
    DECLARE v_account_number VARCHAR(255);
    DECLARE v_branch_id INT;
    DECLARE v_due_date DATE;
    DECLARE v_new_penalty DECIMAL(10,2);
    DECLARE v_credit_account_id INT;
    DECLARE v_posting_date DATE;
    DECLARE v_mt_id INT;

    DECLARE cur CURSOR FOR
        SELECT
            premiums.id,
            accounts.id,
            accounts.AccountNumber,
            accounts.branch_id,
            premiums.DueDate,
            CASE
                WHEN accounts.extra_info->>'$.penalty' != 'null' AND CAST(accounts.extra_info->>'$.penalty' AS DECIMAL(10, 2)) > 0 THEN ROUND(premiums.Amount * CAST(accounts.extra_info->'$.penalty' AS DECIMAL(10, 2)) / 100)
                WHEN accounts.scheme_json->>'$.panelty' != 'null' AND CAST(accounts.scheme_json->>'$.panelty' AS DECIMAL(10, 2)) > 0 THEN ROUND(premiums.Amount * CAST(accounts.scheme_json->'$.panelty' AS DECIMAL(10, 2)) / 100)
                ELSE LEAST(dealers.loan_panelty_per_day * 30, 300)
            END AS new_panelty_charged,
            pnt.id AS creditAccount,
            DATE_ADD(
                premiums.DueDate,
                INTERVAL
                CASE
                    WHEN
                        COALESCE(accounts.extra_info->>'$.penalty', 'null') NOT IN ('null', '')
                        AND CAST(accounts.extra_info->>'$.penalty' AS DECIMAL(10,2)) > 0
                    THEN IFNULL(CAST(accounts.scheme_json->>'$.panelty_grace' AS SIGNED), 0)
                    WHEN
                        COALESCE(accounts.scheme_json->>'$.panelty', 'null') NOT IN ('null', '')
                        AND CAST(accounts.scheme_json->>'$.panelty' AS DECIMAL(10,2)) > 0
                    THEN IFNULL(CAST(accounts.scheme_json->>'$.panelty_grace' AS SIGNED), 0)
                    ELSE 1
                END DAY
            ) AS PostingDate
        FROM premiums
        JOIN accounts ON premiums.account_id = accounts.id
        JOIN branches b ON accounts.branch_id = b.id
        LEFT JOIN dealers ON accounts.dealer_id = dealers.id
        LEFT JOIN accounts pnt ON pnt.AccountNumber = CONCAT(b.Code, ' Penal Interest Received On ', accounts.scheme_name)
            AND pnt.branch_id = accounts.branch_id
        WHERE
            DATE_ADD(
                premiums.DueDate,
                INTERVAL
                CASE
                    WHEN
                        COALESCE(accounts.extra_info->>'$.penalty', 'null') NOT IN ('null', '')
                        AND CAST(accounts.extra_info->>'$.penalty' AS DECIMAL(10,2)) > 0
                    THEN IFNULL(CAST(accounts.scheme_json->>'$.panelty_grace' AS SIGNED), 0)
                    WHEN
                        COALESCE(accounts.scheme_json->>'$.panelty', 'null') NOT IN ('null', '')
                        AND CAST(accounts.scheme_json->>'$.panelty' AS DECIMAL(10,2)) > 0
                    THEN IFNULL(CAST(accounts.scheme_json->>'$.panelty_grace' AS SIGNED), 0)
                    ELSE 1
                END DAY
            ) <= p_on_date
            AND premiums.Paid = FALSE
            AND premiums.PaidOn IS NULL
            AND premiums.PaneltyCharged = 0
            AND accounts.is_given_for_legal_process = TRUE
            AND accounts.legal_process_given_date IS NOT NULL
            AND DATE_FORMAT(premiums.DueDate, '%Y-%m') >= DATE_FORMAT(accounts.legal_process_given_date, '%Y-%m')
            AND (
                COALESCE(accounts.scheme_json->>'$.panelty', 'null') NOT IN ('null', '')
                OR dealers.loan_panelty_per_day > 0
                OR (
                    COALESCE(accounts.extra_info->>'$.penalty', 'null') NOT IN ('null', '')
                    AND CAST(accounts.extra_info->>'$.penalty' AS DECIMAL(10,2)) > 0
                )
            )
            AND accounts.ActiveStatus = TRUE
            
            AND accounts.scheme_type = 'Loan';

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

    OPEN cur;

    read_loop: LOOP
        FETCH cur INTO v_premium_id, v_account_id, v_account_number, v_branch_id, v_due_date, v_new_penalty, v_credit_account_id, v_posting_date;

        IF done THEN
            LEAVE read_loop;
        END IF;

        INSERT INTO memorandum_transactions (name, memorandum_type, staff_id, branch_id, narration, created_at)
        VALUES (
            0,
            'PenalInterestAmountDebit',
            p_staff_id,
            v_branch_id,
            CONCAT('Penal Interest Received On Loan Account', ' ', v_account_number, ' ', 'For ', ' ', MONTHNAME(v_due_date)),
            v_posting_date
        );

        SET v_mt_id = LAST_INSERT_ID();

        INSERT INTO memorandum_transactionsrow
            (memorandum_transaction_id, account_id, tax, tax_amount, tax_percentage, tax_narration, amountDr, amountCr, created_at, tax_excluded_amount)
        VALUES
            (v_mt_id, v_account_id, 0, 0, 0, NULL, v_new_penalty, 0, v_posting_date, 0);

        INSERT INTO memorandum_transactionsrow
            (memorandum_transaction_id, account_id, tax, tax_amount, tax_percentage, tax_narration, amountDr, amountCr, created_at, tax_excluded_amount)
        VALUES
            (v_mt_id, v_credit_account_id, 0, 0, 0, NULL, 0, v_new_penalty, v_posting_date, 0);

        UPDATE premiums
        SET PaneltyCharged = v_new_penalty,
            updated_at = v_posting_date
        WHERE id = v_premium_id;

    END LOOP;

    CLOSE cur;
END
/* procedure END*/
/* call procedure */
CALL InsertPenalInterestOnLegalProcessAccounts ('2026-09-02', 476);

/* 04-09-2026 */

INSERT INTO
    `transaction_types` (
        `id`,
        `name`,
        `FromAC`,
        `ToAC`,
        `Default_Narration`
    )
VALUES (
        NULL,
        'PaymentVoucher',
        NULL,
        NULL,
        ''
    ),
    (
        NULL,
        'DepositTransfer',
        NULL,
        NULL,
        ''
    );

INSERT INTO
    `transaction_types` (
        `id`,
        `name`,
        `FromAC`,
        `ToAC`,
        `Default_Narration`
    )
VALUES (
        NULL,
        'JV TDS',
        NULL,
        NULL,
        ''
    );

INSERT INTO
    `transaction_types` (
        `id`,
        `name`,
        `FromAC`,
        `ToAC`,
        `Default_Narration`
    )
VALUES (
        NULL,
        'Default Account Amount Withdrawal',
        NULL,
        NULL,
        ''
    );

/*  
this query solution for database import time errors coming
(echo "SET SESSION innodb_strict_mode=0;"; cat backup___20260929200001.sql ) | mysql -uroot -p bhawani
*/

INSERT INTO
    `transaction_types` (
        `id`,
        `name`,
        `FromAC`,
        `ToAC`,
        `Default_Narration`
    )
VALUES (
        NULL,
        'PRECLOSER INTEREST RECEIVED',
        NULL,
        NULL,
        ''
    );