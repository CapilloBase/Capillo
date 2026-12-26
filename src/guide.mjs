// Editorial content for the public guide. Slugs match links in the app.
export const guide = [
  [
    '',
    'Get started',
    'Overview',
    'Capillo in brief',
    'Capillo is a proposed venue for synthetic perpetuals on US small-cap stock prices. It would settle in USDC on Base.',
    [
      [
        'Where things stand',
        'This preview uses fictional markets, prices and balances. Capillo is at the design stage. No contracts are deployed and the design has not been audited.',
      ],
      [
        'One pool takes the other side',
        'A perpetual gives you exposure to a price without an expiry date. A long gains when the price rises. A short gains when it falls. Neither gives you stock, dividends or voting rights.',
        'The Well takes the other side of each trade. When a trader makes money, the Well pays. Its depositors can lose some or all of their capital. There is no order book.',
      ],
      [
        'Try the example',
        'Open ABCD, a fictional small-cap market. The ticket starts with 30 USDC at 3× leverage. Review the fee, the indicative fill and the liquidation estimate before confirming the simulation.',
        'Open Demo settings and advance time by one minute. Move the price up or down 10%, then check the position and try closing half. You can reset the local account at any time.',
      ],
      [
        'Before you use the numbers',
        'The 25,000 USDC pool, leverage limits, fees and risk parameters are proposals. The demo also needs sample values for maintenance, borrow and other settings that remain open. No value here is a live quote.',
      ],
    ],
    ['Try the example', '/trade/ABCD'],
  ],
  [
    'markets',
    'Get started',
    'Listing rules',
    'What qualifies for a market',
    'A US listing must pass four tests. A failure moves the market to close-only, so traders can still reduce existing exposure.',
    [
      [
        'Four listing tests',
        [
          ['Test', 'Proposed threshold'],
          ['Company', 'US-listed, market cap below $2 billion'],
          ['Stock price', 'At least $1'],
          ['Dollar volume', 'At least $2 million a day on average over 20 trading sessions'],
          ['Price coverage', 'A live anchor feed with a matching audit for the last regular session'],
        ],
      ],
      [
        'Small and micro caps',
        'A company below $300 million is in the micro tier. At $300 million or above, a qualifying company is in the small tier. A sub-$5 flag identifies additional price risk. These labels affect the limits shown on the board.',
      ],
      [
        'Manual checks',
        'At launch the design calls for manual listing records with evidence links and a maximum age of 14 days. The team still needs to confirm the source and its terms of use for every input. A pending split keeps the market close-only until a full session has passed after it takes effect.',
      ],
      [
        'How many markets',
        'The initial scope is up to 8–12 names, subject to verified coverage. The ten names in this preview are fictional examples. They do not identify proposed listings.',
      ],
    ],
    ['Browse markets', '/markets'],
  ],
  [
    'limits',
    'Get started',
    'Position limits',
    'How much can you trade?',
    'The Well’s value sets a loss budget. Each market also has limits on total positions, imbalance and exposure per trade.',
    [
      [
        'Start with open interest',
        'Open interest is the combined notional value of all open positions in a market. If the Well holds 25,000 USDC, the proposed 2% launch ceiling lets one market hold up to 500 USDC. With 320 USDC open in ABCD, 180 USDC remains.',
      ],
      [
        'Apply the lowest limit',
        [
          ['Limit', 'Proposed starting value'],
          ['Gross open interest', '12% of the Well, subject to the 2% launch ceiling'],
          ['One position', '1% of the Well in a regular session'],
          ['Market net skew', '4% of the Well'],
          ['Volume ceiling', '1% of the stock’s 20-session average daily dollar volume'],
          ['Total net exposure', '20% of the Well across all markets'],
        ],
      ],
      [
        'Why net skew matters',
        'Skew is long exposure minus short exposure. A price gap of 50% against a net position of 4% of the Well would cost 2% of the Well. The tighter launch ceiling still applies. A larger move can cost more.',
      ],
      [
        'Your ticket',
        'The maximum in the app also reflects session limits and your existing position. In this demo, each market supports one active position per account. Close it before opening a new one. The maximum margin also accounts for the opening fee.',
      ],
    ],
    ['Inspect exposure', '/ledger'],
  ],
  [
    'orders',
    'Trading',
    'Orders & margin',
    'Opening a position',
    'Choose a direction, post isolated USDC margin and set leverage. Each position has its own margin.',
    [
      [
        'A 90 USDC long',
        'In the ABCD example the mark is $8.00. Margin of 30 USDC at 3× gives 90 USDC of exposure. At the mark that represents 11.25 units of exposure. A 10% move changes the position’s value by about 9 USDC before execution costs.',
        'At 8 basis points, the opening fee is 0.072 USDC. Skew can move the execution price away from the mark. Review the ticket for the actual simulated fill.',
      ],
      [
        'Market orders',
        'In the proposed live flow you would connect an eligible wallet, accept the terms, request a signed quote and authorize USDC. One transaction would post margin and open the position. Wallet permissions and support for the authorization still need verification.',
        'The preview records a local fill when you confirm. You can connect MetaMask or Phantom to display a public address on Base. Orders never request a signature or move funds.',
      ],
      [
        'Trigger orders',
        'Limit and stop orders are Phase 2 proposals. You can preview them locally. Choose a trigger, save it, move the simulated mark in Demo settings, then review the order in the Orders tab. A limit fill must respect your price after spread and skew.',
        'The preview does not reserve funds or execute in the background. Take-gain, stop-loss, bracket, time-sliced orders and a courier for signed submissions are planned features.',
      ],
    ],
    ['Open terminal', '/trade'],
  ],
  [
    'fees',
    'Trading',
    'Fees',
    'What a trade costs',
    'Fees apply to position size. Leverage increases the size of the position, so it also increases the fee paid for a given margin.',
    [
      [
        'Opening and closing',
        [
          ['Tier', 'Each open or close', 'Maximum regular leverage'],
          ['Micro cap', '12 bp · 0.12%', '3×'],
          ['Small cap', '8 bp · 0.08%', '5×'],
        ],
        'One basis point is 0.01%. A 90 USDC small-cap trade costs 0.072 USDC to open. Closing all 90 USDC adds another 0.072 USDC at the same rate.',
      ],
      [
        'Spread, skew and borrow',
        'An order that increases the market imbalance can get a worse price. Reducing the imbalance can improve it. Extra spread applies in certain sessions and on direct exits.',
        'The crowded side pays hourly borrow based on the square of the ratio of net exposure to its cap. Above 80% of gross capacity, both sides pay at least the base rate. The preview uses 0.01% per hour as an illustrative base.',
      ],
      [
        'Other costs',
        'The proposed liquidation penalty is 5% of margin, split equally between the liquidator and the Buffer Fund. A real transaction would also require gas. The demo charges no gas and never runs a liquidation.',
      ],
      [
        'Where fees go',
        'After a possible referral rebate of 0–10%, the proposal allocates 80% to the Well and reserves, 10% to the treasury, 5% to locker fee discounts and 5% to burning. The final two shares would stay locked until a token exists. Skew and borrow charges stay with the Well.',
      ],
    ],
    ['Review a ticket', '/trade'],
  ],
  [
    'sessions',
    'Trading',
    'Market sessions',
    'When a market changes state',
    'The signed session profile controls new exposure, leverage, spreads and liquidation checks. You can still request a reduction in all six states.',
    [
      [
        'Proposed session limits',
        [
          ['Session', 'Micro / small leverage', 'Max size at a $25k Well', 'Extra spread'],
          ['Open', '3× / 5×', '$250', 'Skew only¹'],
          ['Extended', '1.5× / 2.5×', '$125', '0.5%'],
          ['Weekend', '1.5× / 2×', '$62.50 per wallet', '1.5–3%'],
          ['Frozen', 'No opens', '—', 'At least 2%'],
          ['Halted', 'No opens', '—', 'At least 3%'],
          ['Close-only', 'No opens', '—', 'Widened on close'],
        ],
        '¹ A proposed opening guard adds 0.5% for the first 20 minutes. Market and global caps can reduce any ticket further.',
      ],
      [
        'What causes a change',
        'Extended trading needs a fresh anchor. A stale mark can freeze trading. An exchange pause can halt the market. A failed listing check or a pending corporate action can make it close-only. After a large gap, new positions wait for consistent reports.',
      ],
      [
        'Try a session',
        'Open Demo settings and choose a session. The ticket will update leverage and size limits. The sample company above $2 billion remains close-only even when you select Open. The demo does not follow the live exchange calendar.',
      ],
    ],
    ['View market status', '/status'],
  ],
  [
    'weekend',
    'Trading',
    'Weekend mode',
    'Trading on a held mark',
    'The weekend price can differ materially from the price when the stock reopens.',
    [
      [
        'What stays fixed',
        'The proposed weekend mode holds the last regular-session mark, usually Friday’s close. It is a reference for the weekend, not a current stock quotation.',
      ],
      [
        'Smaller exposure',
        'New trades use a proposed spread of 1.5–3% and an allowance of 0.25% of pool value per wallet. At a 25,000 USDC Well, that is 62.50 USDC before market caps. The demo uses a 2% spread.',
      ],
      [
        'Liquidation and reopening',
        'Only margin erosion from borrow can trigger liquidation while the mark is held. A price move alone cannot. At reopening, a large gap can trigger a breaker. A proposed 20-minute guard applies when trading resumes.',
      ],
      [
        'Try it locally',
        'Set the desired sample price before choosing Weekend. The demo applies the selected price as the held mark. It has no access to Friday’s actual close.',
      ],
    ],
    ['Open terminal', '/trade'],
  ],
  [
    'prices',
    'Trading',
    'Prices & liquidation',
    'The mark and the anchor',
    'The mark is the price used to value the position. The anchor is a separate signed reference used to check the mark.',
    [
      [
        'The proposed price path',
        'An independent group reads a source feed on chain 4663 and signs an anchor report for Base. Two of three anchor signers must agree. A separate pair of hosts signs marks. A normal in-band mark needs one mark signer. Out-of-band prices require both mark signers and two anchor co-signatures.',
      ],
      [
        'What can still fail',
        'The two groups may rely on one underlying feed. A bad observation can then pass both checks. The team must verify coverage, cadence and usage rights before launch. If that check fails, the venue does not open.',
      ],
      [
        'Liquidation takes time',
        'During regular and extended sessions, both prices must be fresh and agree within tolerance. The position must stay below maintenance throughout a 180-second window with at least three accepted marks. A brief excursion that recovers inside the window cannot trigger liquidation.',
        'This delay can increase losses in a sustained crash. A halt, freeze, active breaker or sequencer problem can also block liquidations. Weekend rules differ.',
      ],
      [
        'About the displayed estimate',
        'The example ticket assumes maintenance of 5% of notional. This is a local illustration and differs from the proposed 5% penalty on margin. Final settings are undecided. The chart uses generated prices and never liquidates a position automatically.',
      ],
    ],
    ['Inspect a market', '/trade/ABCD'],
  ],
  [
    'exits',
    'Trading',
    'Exits & claims',
    'Reducing a position',
    'You can reduce by a percentage or enter a size. The preview recalculates costs and shows what would return to the account.',
    [
      [
        'Close with a quote',
        'The proposed flow requests a close quote. The position must be at least one block and one second older than its opening transaction. A gain inside the first 60 seconds is capped at 0.25% of the size closed. Losses still apply.',
      ],
      [
        'Exit at mark',
        'If a quote does not arrive, the design provides a direct contract call, exitAtMark. It requires ETH on Base for gas. The fallback spread can be wider. If the mark is suspect but a fresh anchor exists, the contract can use the worse price for the trader.',
        'When neither price is fresh, an exit at the last accepted mark realizes losses and pays no gain. You can wait for a fresh mark instead. A chain outage can delay inclusion even when the contract permits exits.',
      ],
      [
        'Claim Desk',
        'The proposed hourly gain limit is shared across traders. At 2% of a 25,000 USDC Well, it allows 500 USDC per rolling hour. Any excess becomes a claim with an initial one-hour delay. The remaining margin is not subject to the gain delay. A guardian can freeze a suspect claim for review for up to 72 hours.',
      ],
      [
        'Try a deferred gain',
        'Open the ABCD example. Advance time by a minute, move the price up, then exhaust the hourly allowance in a separate settings change. The demo applies the allowance to net gains. Close the long and check the Claim Desk. Advance an hour to release the sample payment.',
      ],
    ],
    ['Open the Claim Desk', '/portfolio#claim-desk'],
  ],
  [
    'well',
    'Liquidity',
    'The Well',
    'How Well shares work',
    'Depositors supply the capital that backs trades. A share represents a portion of the Well and can lose value.',
    [
      [
        'Request a deposit',
        'A deposit request sets aside USDC. At the next mark epoch, the higher of the share prices at request and settlement determines your shares. A higher price buys fewer shares. You can cancel a pending deposit. The proposed starting cap is 25,000 USDC.',
      ],
      [
        'Request a withdrawal',
        'A withdrawal sets shares aside. You receive the lower of the two share values. If you request 100 shares at $1 and the next mark is $0.95, a full fill returns 95 USDC. If it moves to $1.05, a full fill returns 100 USDC.',
      ],
      [
        'When cash is short',
        'Withdrawals fill proportionally from available cash. The remainder stays in the queue and cannot be cancelled. After a withdrawal has waited more than 72 hours, the proposed rules block opens and halve caps until it fills. This is not a 72-hour payout guarantee.',
        'If marks stop advancing for 72 hours, the proposed fallback would let withdrawals settle against the last recorded value, subject to free cash and the same pricing rule.',
      ],
      [
        'Try a partial fill',
        'Start with a withdrawal of 100 demo shares. Choose Simulate next mark, lower the share value by 5% and set available cash to 50%. You receive 47.50 USDC. The other 50 shares remain in the queue. The demo uses selected share values in place of live portfolio accounting.',
      ],
    ],
    ['Open the Well', '/well'],
  ],
  [
    'risks',
    'Liquidity',
    'Risks',
    'How losses reach the pool',
    'Both traders and depositors can lose money. The proposed buffers and market limits cannot guarantee that principal will be returned.',
    [
      [
        'Traders',
        'Leverage makes both gains and losses larger relative to margin. You can lose your entire isolated margin. An exit during a freeze or a halt may carry a large spread. Gain limits can delay a payout, and an exit on a stale mark with no fresh anchor pays no gain.',
      ],
      [
        'Depositors',
        'The Well pays winning traders. Several stocks can gap together or move further than the assumed stress. The pool may have no practical hedge. Withdrawal requests can remain outstanding for more than 72 hours.',
      ],
      [
        'Where bad debt goes',
        'A market records any shortfall after margin runs out. Its opens stop. The Buffer Fund absorbs losses first, then the junior First-Loss Layer, then the Well. If the Well cannot cover the debt, auto-deleveraging affects the market that generated it.',
        'The Buffer Fund targets 10% of pool value and may start empty. The team bond is unconfirmed. The public ledger in this demo shows a zero-seed example.',
      ],
      [
        'Dependencies',
        'Signing groups can be compromised or read the same faulty price. Slower liquidations can increase bad debt. USDC restrictions, chain outages and contract defects can delay or prevent withdrawals. The team is pseudonymous. No audit or deployment has been completed.',
      ],
    ],
    ['Open the ledger', '/ledger'],
  ],
  [
    'notches',
    'Protocol',
    'Notches & $CPLO',
    'Activity points and token status',
    'No token yet. Any contract address is fake.',
    [
      [
        'Notches',
        'Notches are planned activity points. Eligible fees and referrals who actually trade would count. Raw trading volume would carry no weight. Round trips under 60 seconds would be excluded, related accounts grouped and weekly caps applied.',
      ],
      [
        'Notch Board',
        'The design calls for a weekly public ranking and an on-chain record of the score set. The preview uses fictional accounts. Official scores have not been issued. Notches carry no token claim.',
      ],
      [
        'Proposed uses of $CPLO',
        'If separately approved, the token could support fee grades, listing preferences and junior risk capital. Junior stakes could be lost in full. A listing vote could never bypass the eligibility tests. Holding a token would give no right to trading fees or the pool. No launch has been set.',
      ],
    ],
    ['View the sample board', '/notches'],
  ],
  [
    'status',
    'Protocol',
    'Launch status',
    'Before trading can open',
    'Capillo is a pre-launch design dated 25 December 2026. This preview simulates the product locally. No real trading, deposits or token transfers are available.',
    [
      [
        'Connect a wallet',
        'Use Connect wallet to choose MetaMask or Phantom in a supported browser. If prompted, share a public address, then select Base mainnet. Your address appears in the header. The demo works without a connection and never uses your wallet balance.',
      ],
      [
        'The first decision',
        'G1 requires a usable feed for eligible US small caps, a measured update cadence and permission to carry those values to Base. If the check fails, there is no launch.',
      ],
      [
        'What still needs verification',
        [
          ['Check', 'Open question'],
          ['G1', 'Price availability, frequency and usage rights'],
          ['G2', 'USDC version, roles and authorization support'],
          ['G3', 'Base chain parameters and sequencer checks'],
          ['G4', 'Engine licensing and reuse rights'],
          ['G5', 'Current market coverage at other venues'],
          ['G6', 'Terms for additional prices, halt notices and listing data'],
          ['G7', 'Name, ticker and public claims at launch'],
          ['G8', 'Current Base documentation and integration assumptions'],
        ],
      ],
      [
        'Milestones',
        'Phase 1 covers isolated perpetuals, direct exits, the Well, risk controls, the ledger and status reporting. Phase 2 would add signed orders, a courier, public API and agent tools, and Notches. Any token release remains a separate decision.',
        'Options and additional market types require further evidence, separate controls and new approval. They are outside the current terminal.',
      ],
      [
        'Who is involved',
        'The project is unaudited. Network and asset names identify the proposed infrastructure. No partner endorsement is implied.',
      ],
    ],
    ['Read the roadmap', '/#roadmap'],
  ],
  [
    'terms',
    'About this demo',
    'Demo terms',
    'Using the preview',
    'This is an interactive demonstration of a proposed product. No service, live account or securities transaction is offered here.',
    [
      [
        'Sample activity',
        'Prices, accounts, ranks, company names and balances are illustrative. Simulated holdings cannot be redeemed or withdrawn for value. Nothing in the preview creates a claim on Capillo, a stock, a pool or a token.',
      ],
      [
        'No funds or credentials',
        'Do not send money or enter private keys, recovery phrases or wallet credentials. An optional wallet connection displays your address and network. There is no deposit address. No token yet. Any contract address is fake.',
      ],
      [
        'Before any launch',
        'Availability, regional restrictions, final terms, contract parameters and supporting data still need review. The proposed design may change or never launch.',
      ],
    ],
    ['Read about risk', '/docs/risks'],
  ],
  [
    'privacy',
    'About this demo',
    'Privacy',
    'What stays in your browser',
    'The simulation stores its state on your device so you can move between screens and return to the same account.',
    [
      [
        'Local data',
        'The workspace saves sample positions, fees, activity, watchlist changes, requests, claims, demo settings and display preferences in browser storage for this site. The app does not ask for identities, wallet secrets or payment details.',
      ],
      [
        'Optional wallet connection',
        'Choose MetaMask or Phantom to share your selected public address and network. If your wallet uses a different network, you can switch to Base. Adding a network changes your wallet settings. No signature or transfer is required.',
        'The app keeps your address in memory and remembers only the wallet choice for this tab. It checks the account again as you move between pages. It does not send the address to a trading server or add it to demo receipts.',
        'Disconnect clears the connection in this tab. Remove the site permission in your wallet to revoke access. Your wallet provider and its network services have their own privacy policies.',
      ],
      [
        'Sharing and export',
        'The workspace loads its own assets and fonts. It does not send the simulated orders to a trading server or analytics service. Export activity creates a CSV on your device. Anyone with access to the same browser profile may see saved activity.',
      ],
      [
        'Clearing your session',
        'Choose Demo settings and Reset demo to restore sample balances and activity. Theme and sidebar preferences remain. Clearing site data in your browser also removes those preferences. Downloaded CSV files are separate.',
      ],
    ],
    ['Go to portfolio', '/portfolio'],
  ],
]
export const guideUrl = (key) => (key ? '/docs/' + key : '/docs')
export const topic = (key) => guide.find((row) => row[0] === key)
