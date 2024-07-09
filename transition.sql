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
    a.sig_image = CONCAT('uploads/', f.filename);

UPDATE accounts a
JOIN filestore_file f ON a.doc_image_id = f.id
SET
    a.doc_image = CONCAT('uploads/', f.filename);

UPDATE accounts_pending a
JOIN filestore_file f ON a.sig_image_id = f.id
SET
    a.sig_image = CONCAT('uploads/', f.filename);

UPDATE accounts_pending a
JOIN filestore_file f ON a.doc_image_id = f.id
SET
    a.doc_image = CONCAT('uploads/', f.filename);

UPDATE documents_submitted a
JOIN filestore_file f ON a.doc_image_id = f.id
SET
    a.doc_image = CONCAT('uploads/', f.filename);

UPDATE members a
JOIN filestore_file f ON a.doc_image_id = f.id
SET
    a.doc_image = CONCAT('uploads/', f.filename);

UPDATE member_documnets a
JOIN filestore_file f ON a.doc_image_id = f.id
SET
    a.doc_image = CONCAT('uploads/', f.filename);

UPDATE xbank_employees a
JOIN filestore_file f ON a.employee_image_photo_id = f.id
SET
    a.employee_image_photo = CONCAT('uploads/', f.filename);

UPDATE xbank_employees a
JOIN filestore_file f ON a.employee_image_signature_id = f.id
SET
    a.employee_image_signature = CONCAT('uploads/', f.filename);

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
        '[{"label": "NACH Registration Fees Charge Received", "value": "nach_registration_fees_charge_received"}, {"label": "NACH Transaction File Canceling Charge Received", "value": "nach_transaction_file_canceling_charge_received"}, {"label": "Society Notice Charge Received", "value": "society_notice_sent"}, {"label": "Visit Charge", "value": "visit_charge"}, {"label": "Legal Notice Charge Received", "value": "legal_notice_sent"}, {"label": "Vechicle Godown Rent Received", "value": "godowncharge_debited"}, {"label": "Legal Notice Sent For Bike Auction Charge Received", "value": "legal_notice_sent_for_bike_auction"}, {"label": "Final Recovery Notice Charge Received", "value": "final_recovery_notice_sent"}, {"label": "Cheque Return Charge Received", "value": "cheque_returned"}, {"label": "Cheque Return Notice Charge Received", "value": "notice_sent_after_cheque_returned"}, {"label": "LEGAL CASE CHARGE RECEIVED", "value": "legal_expenses_received"}, {"label": "NOC Handling Charge", "value": "noc_handling_charge_received"}, {"label": "Insurance Processing Fees", "value": "insurance_processing_fees"}, {"label": "File Cancel Charge Received", "value": "file_cancel_charge"}, {"label": "PRINTING & STATIONERY Charge Received", "value": "staff_stationary_charge_received"}, {"label": "GST OTHER CHARGE RECEIVED", "value": "gst_other_charge"}]'
    );
INSERT INTO
    config (config_key, config_value)
VALUES (
        'Default_Type',
        '[
        {"label": "P&L INCOME", "value": "P&L_INCOME"}, 
        {"label": "P&L EXPENSES", "value": "P&L_EXPENSES"},
        {"label": "Deposits-Liabilities", "value": "Deposits_Liabilities"}, 
        {"label": "Capital Account", "value": "Capital_Account"}, 
        {"label": "Suspense Account", "value": "Suspense_Account"}, 
        {"label": "Current Liabilities", "value": "Current_Liabilities"}, 
        {"label": "Current Assets", "value": "Current_Assets"}, 
        {"label": "Fixed Assets", "value": "Fixed_Assets"}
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
    td.saving_branch_id = a.branch_id;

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
ALTER TABLE `q_roles` ADD COLUMN `permissions` JSON NULL;
-- 07-6-24
-- UPDATE q_roles
-- SET permission = {"menus":[],"routes":[]},
-- WHERE
--     name = 'admin';
-- 13-06-24
UPDATE members
SET
    CurrentAddress_Json = '{"current_colony":"","current_village":"","current_post":"","current_tehsil":"","current_district":"","current_city":"","current_landmark":"","current_pin_code":""}'
WHERE
    CurrentAddress_Json IS NULL;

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

ALTER TABLE account_legal_info
CHANGE cheque_bounce_notice_delivered_date cheque_bounce_notice_delivered_date DATE NULL;
-- ALTER TABLE account_legal_info CHANGE count_place court_place varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL;
-- ALTER TABLE account_legal_info CHANGE count_name court_name varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL;


