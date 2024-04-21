-- Set the dateSystem for which the process is being run
SET @on_date = CURRENT_DATE(); -- Replace with your logic to set the dateSystem

-- Step 1: Update Premiums
WITH RankedPremiums AS (
    SELECT
        p.id,
        p.account_id,
        p.DueDate,
        p.PaidOn,
        ROW_NUMBER() OVER (PARTITION BY p.account_id ORDER BY p.id DESC) AS rn
    FROM premiums p
    INNER JOIN accounts a ON p.account_id = a.id
    WHERE a.account_type = 'DDS2'
      AND a.MaturedStatus = 0
      AND p.DueDate <= @on_date
),
PremiumsToUpdate AS (
    SELECT
        rp.id,
        (SELECT COUNT(*)
         FROM premiums p2
         WHERE p2.account_id = rp.account_id
           AND p2.PaidOn < IF(rp.rn = 1,
                              DATE_ADD(rp.DueDate, INTERVAL 1 DAY),
                              DATE_ADD(LAST_DAY(rp.DueDate), INTERVAL 1 DAY))
           AND p2.id <= rp.id) AS new_paid_count
    FROM RankedPremiums rp
)
UPDATE premiums p
INNER JOIN PremiumsToUpdate ptu ON p.id = ptu.id
SET p.Paid = ptu.new_paid_count;

DROP TABLE IF EXISTS TempDailyClosing;

-- Step 2: Calculate Interest and Mark Accounts as Matured
CREATE TABLE IF NOT EXISTS TempDailyClosing (
    account_id INT,
    branch_id INT,
    branch_code VARCHAR(10),
    scheme_id INT,
    total_paid_premiums DECIMAL(10,2),
    interest_due DECIMAL(10,2),
    premium_mode VARCHAR(10),
    matured_status BOOLEAN,
    previously_paid_interest DECIMAL(10,2)  DEFAULT 0
);

-- Populate the temporary table with required data
INSERT INTO TempDailyClosing (account_id, branch_id, branch_code, scheme_id, total_paid_premiums, premium_mode, matured_status)
SELECT
    a.id,
    a.branch_id,
    b.Code AS branch_code,
    a.scheme_id,
    SUM(IFNULL(p.Amount, 0)) AS total_paid_premiums,
    s.PremiumMode,
    DATE_ADD(DATE(a.created_at), INTERVAL s.MaturityPeriod MONTH)  <= @on_date AS matured_status
FROM accounts a
LEFT JOIN branches b ON a.branch_id = b.id
LEFT JOIN premiums p ON a.id = p.account_id AND p.Paid >= 1
INNER JOIN schemes s ON a.scheme_id = s.id
WHERE a.account_type = 'DDS' AND a.MaturedStatus = FALSE
GROUP BY a.id;

-- Calculate previously paid interest
UPDATE TempDailyClosing tdc
SET tdc.previously_paid_interest = IFNULL((
    SELECT SUM(IFNULL(tr.amountCr, 0))
    FROM transaction_row tr
    INNER JOIN transaction_types tt ON tr.transaction_type_id = tt.id
    WHERE tt.name = 'InterestPostingsInDDSAccounts'
      AND tr.account_id = tdc.account_id
      AND tr.created_at < @on_date
),0);

-- Calculate interest for each account
UPDATE TempDailyClosing tdc
INNER JOIN Schemes s ON tdc.scheme_id = s.id
SET tdc.interest_due = CASE
    WHEN tdc.premium_mode = 'Y' THEN ((tdc.total_paid_premiums + tdc.previously_paid_interest) * s.Interest) / 100
    ELSE ((tdc.total_paid_premiums + tdc.previously_paid_interest) * s.Interest) / 1200
END;

-- Update the MaturedStatus of accounts
UPDATE accounts a
INNER JOIN TempDailyClosing tdc ON a.id = tdc.account_id
SET a.MaturedStatus = tdc.matured_status
WHERE tdc.matured_status = TRUE;


DROP PROCEDURE ProcessInterestTransactions;

DELIMITER //
CREATE PROCEDURE ProcessInterestTransactions()
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE v_account_id INT;
    DECLARE v_branch_id INT;
    DECLARE v_interest_due DECIMAL(10,2);
    DECLARE v_transaction_id INT;
    DECLARE cur CURSOR FOR
        SELECT account_id, branch_id, interest_due
        FROM TempDailyClosing
        WHERE interest_due > 0;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

    OPEN cur;

    read_loop: LOOP
        FETCH cur INTO v_account_id, v_branch_id, v_interest_due;
        IF done THEN
            LEAVE read_loop;
        END IF;

        -- Create a new transaction
        INSERT INTO transactions (branch_id, transaction_type_id, created_at)
        VALUES (v_branch_id,10, CURRENT_DATE());
        SET v_transaction_id = LAST_INSERT_ID();

        -- Insert into transaction_rows table
        INSERT INTO transaction_row (transaction_id, account_id, amountCr,transaction_type_id, staff_id, branch_id, accounts_in_side, scheme_id, balance_sheet_id)
        VALUES (v_transaction_id, v_account_id, v_interest_due,10,1,2,0,0,0);

    END LOOP;

    CLOSE cur;
END //

DELIMITER ;

call ProcessInterestTransactions()

-- Cleanup
-- DROP TEMPORARY TABLE IF EXISTS TempDailyClosing;

-- DDS Premiums Update

-- WITH RankedPremiums AS (
--     SELECT
--         p.id,
--         p.account_id,
--         p.DueDate,
--         p.PaidOn,
--         ROW_NUMBER() OVER (PARTITION BY p.account_id ORDER BY p.id DESC) AS rn
--     FROM Premiums p
--     INNER JOIN Accounts a ON p.account_id = a.id
--     WHERE a.type = 'DDS2'
--       AND a.MaturedStatus = 0
--       AND p.DueDate <= @on_date
-- ),
-- PremiumsToUpdate AS (
--     SELECT
--         rp.id,
--         (SELECT COUNT(*)
--          FROM Premiums p2
--          WHERE p2.account_id = rp.account_id
--            AND p2.PaidOn < IF(rp.rn = 1,
--                               DATE_ADD(rp.DueDate, INTERVAL 1 DAY),
--                               DATE_ADD(LAST_DAY(rp.DueDate), INTERVAL 1 DAY))
--            AND p2.id <= rp.id) AS new_paid_count
--     FROM RankedPremiums rp
-- )
-- UPDATE Premiums p
-- INNER JOIN PremiumsToUpdate ptu ON p.id = ptu.id
-- SET p.Paid = ptu.new_paid_count;
