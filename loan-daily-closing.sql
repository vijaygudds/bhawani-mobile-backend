UPDATE premiums
JOIN accounts ON premiums.account_id = accounts.id
LEFT JOIN dealers ON accounts.dealer_id = dealers.id
JOIN schemes ON accounts.scheme_id = schemes.id
SET premiums.PaneltyCharged = CASE
    WHEN schemes.panelty > 0 THEN ROUND(premiums.Amount * schemes.panelty / 100)
    ELSE LEAST(dealers.loan_panelty_per_day * 30, 300) -- Max penalty limit
END
WHERE DATE_ADD(premiums.DueDate, INTERVAL IF(schemes.panelty > 0, IFNULL(schemes.panelty_grace, 0), 1) DAY) <= @on_date
  AND premiums.Paid = FALSE
  AND accounts.branch_id = @branch_id
  AND (accounts.LoanAgainstAccount_id IS NULL OR accounts.LoanAgainstAccount_id = 0);

CREATE TEMPORARY TABLE IF NOT EXISTS TempLoanAccounts (
    account_id INT,
    branch_id INT,
    dealer_id INT,
    scheme_id INT,
    AccountNumber VARCHAR(255),
    Interest DECIMAL(10, 2),
    NumberOfPremiums INT,
    ReducingOrFlatRate VARCHAR(50),
    panelty DECIMAL(10, 2),
    panelty_grace INT,
    total_due_panelty DECIMAL(10, 2),
    last_emi DATE,
    next_due_date DATE,
    calculated_interest DECIMAL(10, 2)
);

INSERT INTO TempLoanAccounts
SELECT
    a.id AS account_id,
    a.branch_id,
    a.dealer_id,
    a.scheme_id,
    a.AccountNumber,
    s.Interest,
    s.NumberOfPremiums,
    s.ReducingOrFlatRate,
    s.panelty,
    s.panelty_grace,
    SUM(CASE WHEN p.PaneltyCharged <> p.PaneltyPosted AND p.DueDate <= @on_date THEN p.PaneltyCharged - p.PaneltyPosted ELSE 0 END) AS total_due_panelty,
    MAX(CASE WHEN p.Paid = 0 THEN p.DueDate ELSE NULL END) AS last_emi,
    MIN(CASE WHEN p.Paid = 0 AND p.DueDate > @on_date THEN p.DueDate ELSE NULL END) AS next_due_date,
    -- Calculating interest based on ReducingOrFlatRate
    CASE
        WHEN s.ReducingOrFlatRate = 'Reducing' THEN ROUND((a.Amount * (s.Interest / 1200) / (1 - (POW(1 / (1 + (s.Interest / 1200)), s.NumberOfPremiums)))) - a.Amount / s.NumberOfPremiums)
        WHEN s.ReducingOrFlatRate = 'Flat' THEN ROUND((a.Amount * s.Interest * (s.NumberOfPremiums + 1)) / 1200) / s.NumberOfPremiums
        ELSE 0
    END AS calculated_interest
FROM accounts a
JOIN premiums p ON a.id = p.account_id
JOIN dealers d ON a.dealer_id = d.id
JOIN schemes s ON a.scheme_id = s.id
WHERE a.branch_id = @branch_id
GROUP BY a.id;


DELIMITER //

CREATE PROCEDURE ProcessLoanAccounts()
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE v_account_id INT;
    DECLARE v_total_due_panelty DECIMAL(10, 2);
    DECLARE v_last_emi DATE;
    DECLARE v_next_due_date DATE;
    DECLARE v_calculated_interest DECIMAL(10, 2);
    DECLARE cur CURSOR FOR SELECT account_id, total_due_panelty, last_emi, next_due_date, calculated_interest FROM TempLoanAccounts;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

    OPEN cur;

    read_loop: LOOP
        FETCH cur INTO v_account_id, v_total_due_panelty, v_last_emi, v_next_due_date, v_calculated_interest;
        IF done THEN
            LEAVE read_loop;
        END IF;

        -- Interest Posting Logic
        IF v_next_due_date IS NOT NULL AND @on_date >= v_next_due_date THEN
            -- INSERT INTO transactions (logic for interest posting based on scheme details)
            -- INSERT INTO transaction_row (logic for interest transaction row)
        END IF;

        -- Penalty Posting Logic
        IF v_total_due_panelty > 0 THEN
            -- INSERT INTO transaction_row (logic for penalty transaction row)
        END IF;

    END LOOP;

    -- Update PaneltyPosted in premiums table
    UPDATE premiums p
    JOIN TempLoanAccounts tla ON p.account_id = tla.account_id
    SET p.PaneltyPosted = p.PaneltyCharged
    WHERE p.DueDate <= @on_date AND p.PaneltyCharged > p.PaneltyPosted;


    CLOSE cur;
END //

DELIMITER ;




/*


	function daily($branch= null,$on_date=null,$test_account=null){

		if(!$on_date) $on_date = $this->api->now;
		if(!$branch) $branch = $this->api->current_branch;

		$this->api->markProgress('Updating_Penalties',0);

		$this->putPaneltiesOnAllUnpaidLoanPremiums($branch,$on_date,$test_account);
		$this->api->markProgress('Updating_Penalties',null);

		$loan_accounts  = $this->add('Model_Active_Account_Loan');
		$q= $loan_accounts->dsql();

		$dealer_join = $loan_accounts->leftJoin('dealers','dealer_id');
		$dealer_join->addField('loan_panelty_per_day');

		$loan_accounts->scheme_join->addField('Interest');
		$loan_accounts->scheme_join->addField('NumberOfPremiums');
		$loan_accounts->scheme_join->addField('ReducingOrFlatRate');
		$loan_accounts->scheme_join->addField('panelty');
		$loan_accounts->scheme_join->addField('panelty_grace');

		$loan_accounts->leftJoin('premiums.account_id')
						->addField('DueDate');

		$loan_accounts->addExpression('due_panelty')->set(function($m,$q)use($on_date){
			return $m->refSQL('Premium')->addCondition('PaneltyCharged','<>',$m->api->db->dsql()->expr('PaneltyPosted'))->addCondition('DueDate','<=',$on_date)->sum($m->dsql()->expr('PaneltyCharged - PaneltyPosted'));
		});

		$loan_accounts->addCondition('branch_id',$branch->id);
		$loan_accounts->addExpression('calculated_due_date')->set(function($m,$q){
			return $q->expr('DATE_ADD([due_date],INTERVAL (IF([panelty]>0,IFNULL([panelty_grace],0),0)) DAY)',
				[
					'due_date'=>$m->getElement('DueDate'),
					'panelty_grace'=>$m->getElement('panelty_grace'),
					'panelty'=>$m->getElement('panelty')
				]);
		})->type('date');

		$loan_accounts->addCondition('calculated_due_date',$on_date);

		if($test_account) $loan_accounts->addCondition('id',$test_account->id);

		// Copy to let be Deactivated in some process in between
		// So, its Not active account
		// will load it by active account id in loop
		$loan_accounts_copy  = $this->add('Model_Account_Loan');
		$q= $loan_accounts_copy->dsql();
		$dealer_join = $loan_accounts_copy->leftJoin('dealers','dealer_id');
		$dealer_join->addField('loan_panelty_per_day');
		$loan_accounts_copy->scheme_join->addField('Interest');
		$loan_accounts_copy->scheme_join->addField('NumberOfPremiums');
		$loan_accounts_copy->scheme_join->addField('ReducingOrFlatRate');
		$loan_accounts_copy->scheme_join->addField('panelty');
		$loan_accounts_copy->scheme_join->addField('panelty_grace');

		$loan_accounts_copy->leftJoin('premiums.account_id')
						->addField('DueDate');

		// Joining from premium will result in multiple records for sme account and hence a
		// load on code ...
		$loan_accounts_copy->_dsql()->group('AccountNumber');


		$loan_accounts_copy->addExpression('due_panelty')->set(function($m,$q)use($on_date){
			return $m->refSQL('Premium')->addCondition('PaneltyCharged','<>',$m->api->db->dsql()->expr('PaneltyPosted'))->addCondition('DueDate','<=',$on_date)->sum($m->dsql()->expr('PaneltyCharged - PaneltyPosted'));
		});



		$i=0;
		$total_count = $loan_accounts->count()->getOne();
		foreach ($loan_accounts as $acc_array) {
			$this->api->markProgress('Loan_Interest_and_Panelty',$i++,$acc_array['AccountNumber'],$total_count);
			$loan_accounts_copy->load($loan_accounts->id);
            $loan_accounts_copy->postInterestEntry($on_date);
			if($loan_accounts_copy['due_panelty'] > 0)
				$loan_accounts_copy->postPanelty($on_date);
		}
		$this->api->markProgress('Loan_Interest_and_Panelty',null);

		// all accounts that has passed their last EMI and has some panelty to be posted
		$time_over_accounts_with_panelty = $this->add('Model_Active_Account_Loan');
		$time_over_accounts_with_panelty->addExpression('due_panelty')->set(function($m,$q)use($on_date){
			return $m->refSQL('Premium')->addCondition('PaneltyCharged','<>',$m->api->db->dsql()->expr('PaneltyPosted'))->addCondition('DueDate','<',$on_date)->sum($m->dsql()->expr('PaneltyCharged - PaneltyPosted'));
		});

		$time_over_accounts_with_panelty->addExpression('last_emi')->set(function($m,$q)use($on_date){
			return $m->refSQL('Premium')->setOrder('DueDate','desc')->setLimit(1)->fieldQuery('DueDate');
		});

		$time_over_accounts_with_panelty->addCondition('branch_id',$branch->id);
		$time_over_accounts_with_panelty->addCondition('due_panelty','>',0);
        $time_over_accounts_with_panelty->addCondition('last_emi','<=',$this->api->previousMonth($on_date));

		if($test_account) $time_over_accounts_with_panelty->addCondition('id',$test_account->id);

		$total_count = $time_over_accounts_with_panelty->count()->getOne();
		$i=1;
		foreach ($time_over_accounts_with_panelty as $junk) {
			$time_over_accounts_with_panelty->postPanelty($on_date);
			$this->api->markProgress('Loan_Post_Panelty_For_Timeover',$i++,$junk['AccountNumber'],$total_count);
		}
		$this->api->markProgress('Loan_Post_Panelty_For_Timeover',null);

	}

	// Not related with Any account ... general for all accounts
	function putPaneltiesOnAllUnpaidLoanPremiums($branch=null,$on_date=null,$test_account=null){
		if(!$on_date) $on_date = $this->api->now;
		if(!$branch) $branch = $this->api->current_branch;

		// if scheme has panelty then apply scheme panelty % else dealer panelty
		$premiums = $this->add('Model_Premium');
		$q = $premiums->dsql();
		$account_join = $premiums->leftJoin('accounts','account_id');
		$account_join->addField('branch_id');
		// Now penalty should be on Loans even against Deposit account IF EFFECTED BY SCHEME PANELTY PERCENTAGES
		$account_join->addField('LoanAgainstAccount_id');
		$dealer_join = $account_join->leftJoin('dealers','dealer_id');
		$dealer_join->addField('loan_panelty_per_day');
		$scheme_join = $account_join->join('schemes','scheme_id');
		$scheme_join->addField('panelty');
		$scheme_join->addField('panelty_grace');

		$premiums->addExpression('calculated_due_date')->set(function($m,$q){
			return $q->expr('DATE_ADD([duedate],INTERVAL (IF([panelty]>0,[panelty_grace],1)) DAY)',
				[
					'duedate'=>$m->getElement('DueDate'),
					'panelty_grace'=>$m->getElement('panelty_grace'),
					'panelty'=>$m->getElement('panelty')
				]);
		})->type('date');

		$premiums->addCondition('calculated_due_date',"<=",$on_date);

		$max_panelty_to_post = $this->api->db->dsql()->expr('IF( [panelty] > 0,(round([amount] * [panelty] /100)),([loan_panelty_per_day] * 30) )',
			[
				'amount'=>$premiums->getElement('Amount'),
				'panelty'=>$premiums->getElement('panelty'),
				'loan_panelty_per_day'=>$premiums->getElement('loan_panelty_per_day')
			]);

		$panelty_to_post = $this->api->db->dsql()->expr('IF( [panelty] > 0,(round([amount] * [panelty] /100)),( IF(([loan_panelty_per_day] + [panelty_charged]) > 300,300,([loan_panelty_per_day] + [panelty_charged])) ) )',
			[
				'amount'=>$premiums->getElement('Amount'),
				'panelty'=>$premiums->getElement('panelty'),
				'loan_panelty_per_day'=>$premiums->getElement('loan_panelty_per_day'),
				'panelty_charged'=>$premiums->getElement('PaneltyCharged')
			]);
		$premiums->addCondition('PaneltyCharged','<',$max_panelty_to_post);
		$premiums->addCondition('Paid',false);
		$premiums->addCondition('branch_id',$branch->id);
		// No Panelties for Loan Against Deposit Accounts
		$premiums->addCondition($premiums->dsql()->expr('([0] is null or [0] = 0)',array($premiums->getElement('LoanAgainstAccount_id'))));
		if($test_account) $premiums->addCondition('account_id',$test_account->id);

		$premiums->_dsql()->set('PaneltyCharged',$panelty_to_post);
        $premiums->_dsql()->sql_templates['update']="update [table] [join] set [set] [where]  [group] [having] [order] [limit]";
        $premiums->_dsql()->update();
		return $premiums;
	}

    	function postInterestEntry($on_date=null){
		// Applicable on all loan accounts that have their premium duedate on on_date

		if(!$on_date) $on_date = $this->api->now;
		if(!$this->loaded()) throw $this->exception('Account Must be loaded to post interest entry');

		$rate = $this['Interest'];
	    $premiums = $this['NumberOfPremiums'];

	    if ($this['ReducingOrFlatRate'] == REDUCING_RATE) {
	        // INTEREST FOR REDUCING RATE OF INTEREST
	        $emi = ($this['Amount'] * ($rate / 1200) / (1 - (pow(1 / (1 + ($rate / 1200)), $premiums))));
	        $interest = round((($emi * $premiums) - $this['Amount']) / $premiums);
	    }
	    if ($this['ReducingOrFlatRate'] == FLAT_RATE or $this['ReducingOrFlatRate'] == 0) {
			//    INTEREST FOR FLAT RATE OF INTEREST
	        $interest = round(($this['Amount'] * $rate * ($premiums + 1)) / 1200) / $premiums;
	    }

	    $interest = round($interest,0);

	    // $interest = interest value for one premium

	    $transaction = $this->add('Model_Transaction');
	    $transaction->createNewTransaction(TRA_INTEREST_POSTING_IN_LOAN,$this->ref('branch_id'),$on_date, "Interest posting in Loan Account ".$this['AccountNumber'],null, array('reference_id'=>$this->id));

	    $transaction->addDebitAccount($this, $interest);
	    $transaction->addCreditAccount($this->ref('branch_id')->get('Code') . SP . INTEREST_RECEIVED_ON . SP. $this['scheme_name'], $interest);

	    $transaction->execute();
	}

	function postPanelty($on_date=null){
		if(!$on_date) $on_date = $this->api->now;
		if(!$this->hasElement('due_panelty')) throw $this->exception('The Account must be called via scheme daily function');

		$transaction = $this->add('Model_Transaction');
		$transaction->createNewTransaction(TRA_PENALTY_ACCOUNT_AMOUNT_DEPOSIT,$this->ref('branch_id'), $on_date, "Penalty deposited on Loan Account for ".date("F",strtotime($on_date)), null, array('reference_id'=>$this->id));

		$amount = $this['due_panelty'];

		$transaction->addDebitAccount($this, $amount);
		$transaction->addCreditAccount($this->ref('branch_id')->get('Code') . SP . PENALTY_DUE_TO_LATE_PAYMENT_ON . SP.  $this['scheme_name'], $amount);

		$transaction->execute();

		// Make all penaltyPosted = penaltyCharged

		$premiums = $this->add('Model_Premium');
		$premiums->addCondition('account_id',$this->id);
		$premiums->_dsql()->set('PaneltyPosted',$this->dsql()->expr('PaneltyCharged'));
		$premiums->_dsql()->update();

	}


*/