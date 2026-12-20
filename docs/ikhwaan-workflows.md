# Ikhwaan Cooperative Portal
## Member and administrator workflow guide
December 2026 | Current application behavior

This guide describes the workflows implemented in the portal at the time of writing. “Member” means an active, approved cooperative member using /portal. “Administrator” means an active administrator or an active member holding an authorized office, using /admin. Some actions require a specific office or a configured signatory policy. Amounts are displayed in naira and stored in kobo.

## Contents
1. Account creation, profile and membership access
2. Member and administrator dashboards
3. Bank account
4. Savings and savings withdrawals
5. Contributions and events
6. Online payments and membership fee
7. Emergency loans and approval
8. Loan repayment and due dates
9. Membership withdrawal
10. Dividends
11. Elections
12. Announcements
13. Manual transactions and statements
14. Administration, settings and audit
15. Operational boundaries and reference routes

## 1. Account creation, profile and membership access
### Member portal
- Start at /. Enter an email address to create an account or sign in. The system emails a six-digit one-time code; the code expires after ten minutes and can only be used once. There is no password sign-in.
- Verify the code, then complete the Personal profile stage and the Next of kin stage at /complete-profile. Each stage can be saved before final submission. Submission puts the application into administrator review; it does not activate membership.
- While awaiting review, use /application-status. The protected member dashboard, statements, payments and member actions are unavailable until the complete profile is approved. Once approved, the configured membership fee may still need to be paid before dashboard access.
- After activation, use /portal/membership to view profile and membership status. Use /portal/membership/edit to update personal and next-of-kin details. Signing out revokes the active session.
### Administrator workspace
- Open /admin/members, search or filter members, and open /admin/members/[id] to review submitted personal, contact, next-of-kin and financial details.
- On the member detail page, approve, reject or suspend access. An incomplete profile cannot be approved. A withdrawn membership cannot be reactivated through this workflow.
- Authorized office assignment is managed through loan settings. An assigned active member keeps their member account and gains the separate administrator workspace; removing the office removes that administrative access.
### Handoff and records
- Email verification proves access to the mailbox, not approval. Administrator review changes membership status. The member receives the resulting access on the next load or sign-in. Member changes and reviews create audit entries.

## 2. Member and administrator dashboards
### Member portal
- /portal shows current savings, contributions, outstanding loan balance and dividend entitlement. It also shows recent transactions, a six-month savings/contribution chart, and the two latest announcements.
- Quick actions open loan application, download a CSV statement, or open membership details. Navigation leads to each dedicated feature page.
### Administrator workspace
- /admin summarizes member counts, applications awaiting review, pending loans, outstanding loans, dated repayment reminders and recent activity.
- Summary cards open the relevant register. Loan reminders distinguish overdue, due today and upcoming installments. The admin workspace refreshes records periodically and also supports manual refresh.
### Handoff and records
- Dashboard values are views of saved records. The dashboard itself does not move money, approve a member or decide a loan.

## 3. Bank account
### Member portal
- Open /portal/bank-account. If no saved account exists, use /portal/bank-account/add to enter bank name, account name and account number. The system validates the fields and preserves leading zeroes in the account number.
- A saved account is displayed on the bank account page and reused by the loan workflow. Valid account details on an older application can also be reused. The ordinary member flow saves one account; it does not offer an edit or replacement action.
### Administrator workspace
- Authorized administrators can see the saved account on the member detail page and in loan details. The withdrawals register shows the saved bank account beside a savings withdrawal request to support the external transfer.
### Handoff and records
- Saving account details is a recordkeeping step. It does not verify ownership with the bank and does not send a transfer. Loan applications use the saved account rather than accepting a different account in each request.

## 4. Savings and savings withdrawals
### Member portal
- At /portal/savings, view the special savings balance, available amount for withdrawal, transaction statement and online deposit form. To add savings, choose a naira amount and continue to Paystack. The balance increases only after successful provider verification and ledger reconciliation.
- To withdraw, enter an amount up to the available balance, or choose “Use full available amount”; enter a reason and submit. A request may cover part or all of available special savings. The request does not end membership.
- Pending and approved requests reserve their amount, preventing multiple requests from exceeding available savings. The gross savings balance is reduced only when a completed bank payout is recorded. The page shows each request’s status, review note and payout reference when available.
### Administrator workspace
- At /admin/withdrawals, review savings withdrawal requests separately from membership withdrawal notices. Inspect member, amount, reason, request date and saved bank details. Approve or reject with a review note.
- After making the transfer through the cooperative bank, a Treasurer or Financial Secretary records the actual bank reference and payout date. The system marks the request Paid and adds one negative “Savings withdrawal” transaction. A paid request cannot be paid twice, and the reference must be unique.
### Handoff and rules
- Request -> Pending -> Approved or Rejected -> Paid. Rejection releases the reservation. Approval retains it until payout. The request and payout are different events; the portal does not initiate a bank transfer.

## 5. Contributions and events
### Member portal
- At /portal/savings, browse active contribution or event cards. A card identifies its purpose, amount, frequency and start month. For recurring schedules, choose the month, quarter or year being paid. One-time funds accept one payment per member.
- Start a Paystack checkout. A pending checkout can be continued. The card shows paid, pending or needs-review states for that member and period. There are no automatic recurring deductions.
### Administrator workspace
- At /admin/contributions, create a fund or event with title, optional description, amount, frequency (once, monthly, quarterly or yearly), start month and active state. Edit the amount or pause future collection.
- Once payments exist, the schedule and frequency are locked to preserve the meaning of past records; the amount for future checkouts may be updated. Review collected payments in /admin/payments and member ledger entries in /admin/transactions.
### Handoff and rules
- A successful verified payment credits the relevant contribution period once. Failed or mismatched provider results do not credit the balance. A received payment that cannot be safely reconciled is flagged for review rather than silently credited.

## 6. Online payments and membership fee
### Member portal
- Following profile approval, pay the configured membership or application fee through /portal/payments when collection is enabled. The payments page lists membership fees, savings, contributions and loan repayments with references and statuses.
- For a pending or received payment, use the available verify action to refresh provider status. A successful, reconciled membership fee unlocks normal portal access where the fee is required.
### Administrator workspace
- At /admin/payments/settings, set the fee amount and enable or pause new online checkouts. This switch also affects savings deposits, contributions and online loan repayments. Paystack must be configured for checkout to work.
- At /admin/payments, search or filter by member, reference, purpose and status. Review successful, pending, failed and needs-review records; follow links to the related member or loan.
### Handoff and rules
- The member is redirected to Paystack to pay. Server-side verification and webhook handling check reference, amount, currency and ownership before applying a ledger effect. Pausing collection stops new checkouts but retains historical and outstanding payment records. The cooperative’s external provider, not the portal, collects card payments.

## 7. Emergency loans and approval
### Member portal
- At /portal/loans, start an emergency loan application. The form uses saved member and bank information; enter requested amount, reason, proposed repayment date and declaration. Save a draft, attach a PDF/PNG/JPEG supporting document when needed, resume, then submit.
- Submission creates a calendar-year queue entry. Outstanding loans normally block another submission unless the configured signatories authorize a one-use exception. An active application can be tracked at /portal/loans/[id]. Unfunded applications may be cancelled before transfer verification begins.
- Review the approved offer: principal, any recorded flat interest, total repayment, written terms and monthly installment dates. Accept or decline the terms. Acceptance allows the cooperative to complete and verify the bank transfer; declining closes the application without debt.
### Administrator workspace
- At /admin/loans/settings, the policy manager assigns actual office holders, required approval offices, required bank-transfer verifiers and document requirement. A submitted loan keeps its policy snapshot even if organization settings later change.
- At /admin/loans, find and open the application. For explicit office policies, the selected offices record required decisions. Historical combination policies may require Financial Secretary financial review, Treasurer availability review and management approval in order. Decisions require notes and create distinct approval records.
- Once the approval rule is satisfied, an authorized official records approved principal, written terms and installment schedule. The member accepts the offer. The cooperative then sends principal through its bank; required signatories verify the same actual transfer reference and date before the portal marks the loan disbursed.
### Handoff and rules
- Typical path: Draft -> Pending -> Under Review -> Approved -> Awaiting Disbursement -> Disbursed -> Repaying -> Completed. Rejection, cancellation, declined offers and renewal remain recorded. Officials cannot approve their own loan. The system checks current office assignments and prevents duplicate disbursement or reuse of a reserved transfer reference.
- The request’s proposed repayment date is not the final schedule. The saved offer and accepted terms control the actual dated installments. The portal does not initiate the bank disbursement.

## 8. Loan repayment and due dates
### Member portal
- At /portal/loans/[id], inspect outstanding balance, dated schedule, payment history and next step. Use /portal/loans/[id]/pay to choose an amount and pay online when Paystack loan repayments are enabled.
- The payment page and loan page show the result after provider verification. Partial repayment is allowed within the outstanding balance. Once total due is settled, the loan becomes Completed.
### Administrator workspace
- At /admin/repayments, inspect overdue, due-today and upcoming dated installments and open the corresponding loan. A Treasurer or Financial Secretary can record a bank repayment with a unique reference against the loan.
- The system applies repayments to the oldest unpaid installment first, then later installments. Admin loan details show transaction, approval, disbursement and repayment history.
### Handoff and rules
- Provider verified or authorized manual repayments reduce the loan balance once. Failed payments and mismatched details do not reduce debt; overpayments are rejected or held for reconciliation. Loan due-date reminders are dashboard indicators; they are not automatic emails.

## 9. Membership withdrawal
### Member portal
- At /portal/membership/withdraw, submit a reason for ending membership. The form explains the three-calendar-month notice and cleared-loan condition. A member cannot submit another notice while one is pending.
- Track Pending, Approved or Rejected status and eligibility date on /portal/membership. This is distinct from withdrawing special savings.
### Administrator workspace
- At /admin/withdrawals, inspect the membership notice, reason and eligibility date. Approve or reject with a review note. Approval is blocked until the notice period ends and outstanding loans and open loan applications are resolved.
### Handoff and rules
- Approval changes membership status to Withdrawn. It does not calculate or send a final settlement. Financial settlement, if any, must be handled separately under cooperative policy.

## 10. Dividends
### Member portal
- At /portal/dividends, view approved allocations by period, adjustments, recorded bank payouts and remaining outstanding entitlement. The overview displays total dividend entitlement, not cash already received.
### Administrator workspace
- At /admin/dividends/new, create a draft period with a committee-approved distributable amount and a written allocation basis. At /admin/dividends, add or update each active member’s proposed share. The page previews total shares against the period amount.
- Approve the period only when the shares exactly equal the distributable amount. Approval publishes all member allocations together. After external bank transfers, record each payout with amount, date and unique reference. Record corrections as reasoned positive or negative adjustments; history remains visible.
### Handoff and rules
- Draft period -> reviewed allocations -> approved entitlements -> recorded payouts. A payout cannot exceed the member’s outstanding entitlement. There is no automatic dividend formula: committee policy supplies the amount and basis. Neither approval nor payout recording initiates a bank transfer.

## 11. Elections
### Member portal
- When an administrator opens an election for a position, active members see an in-app election announcement and receive a queued email notice. At /portal/elections, respond before the nomination deadline by choosing “I want to contest” or “I will not contest.”
- A contest response becomes Pending until an administrator approves or rejects it. Each member sees only their own intention status; other members’ intention records are not exposed through the member API. Approved contestants appear on the ballot.
- Wait until the configured voting period. If at least two contestants have been approved, every active member may cast one vote for that position. The vote cannot be changed. Candidate totals remain hidden until results are published after closing.
### Administrator workspace
- At /admin/elections/new, select one cooperative position and set the nomination deadline, voting start and voting end. The deadline must be in the future and before voting begins. Opening the election creates the announcement and queues one email per active member with an email address.
- At /admin/elections, review contest intentions before voting starts. Approve or reject each Pending intention with a note. Monitor approved contestants, turnout and email counts (sent, queued, retrying). Cancel an open ballot when needed, or publish results after the end time.
### Handoff and rules
- Open position -> in-app notice and email queue -> member intention or decline -> admin approval -> scheduled voting -> result publication. The ballot requires at least two approved contestants to open. One member account gets one vote per ballot. Votes are linked to member IDs for duplicate prevention; the implementation is not a cryptographic secret ballot.
- Email jobs are persisted and retried by the election notification worker. SMTP acceptance does not prove inbox delivery. The announcement remains visible even if an email fails.

## 12. Announcements
### Member portal
- The latest two notices appear on /portal. At /portal/announcements, read the full notice list. Election openings are published here automatically with the Election category.
### Administrator workspace
- At /admin/announcements/new, publish a general cooperative notice with title and body. At /admin/announcements, edit or remove existing notices. The audit log records publication, edit and removal actions.
### Handoff and rules
- Announcements are shared read-only content for members. A general announcement does not send email by itself; election opening has its own email queue.

## 13. Manual transactions and statements
### Member portal
- At /portal/savings, inspect savings, contribution and withdrawal ledger entries. Download the CSV statement from /portal or the savings page. The statement includes date, description, type, amount and status for that member only.
### Administrator workspace
- A Treasurer or Financial Secretary uses /admin/transactions/new to record a manual savings or contribution entry for an active member with amount, description and unique external reference. At /admin/transactions, search the register and export a CSV of cooperative transactions.
- Loan repayment recording uses the loan-specific workflow rather than treating an arbitrary member transaction as a repayment. Savings payouts create their own negative ledger entry after the bank reference is recorded.
### Handoff and rules
- The transaction register is append-only in the UI. A manual entry records money already handled elsewhere; it does not trigger a transfer or provider checkout. Positive amounts and unique references are enforced.

## 14. Administration, settings and audit
### Member portal
- Members see only their own private records and shared announcements or elections. They cannot load admin pages or act as an official unless they hold an authorized active office.
### Administrator workspace
- The admin navigation separates Members, Transactions, Loans, Repayments, Withdrawals, Contributions, Payments, Dividends, Elections, Announcements and Audit. Registers provide search, filters or pagination where implemented. Open detail pages to make decisions rather than acting from summaries.
- At /admin/audit, search and page through recorded actions, including member review, financial recording, loan decisions, dividends, elections and notices. Related activity can open member or loan details.
### Handoff and rules
- Page and API authorization are enforced server-side. Financial transaction recording and savings payout recording require a Signatory-B office. Loan actions additionally follow their saved office policy. Audit entries record who performed administrative changes; they do not replace bank or provider records.

## 15. Operational boundaries and reference routes
### Routes
- Member: /portal, /portal/savings, /portal/loans, /portal/payments, /portal/dividends, /portal/elections, /portal/announcements, /portal/bank-account, /portal/membership.
- Administrator: /admin, /admin/members, /admin/transactions, /admin/loans, /admin/repayments, /admin/withdrawals, /admin/contributions, /admin/payments, /admin/dividends, /admin/elections, /admin/announcements, /admin/audit.
### Money and communications
- Paystack handles online collections. The cooperative bank handles loan disbursements, savings withdrawals, dividend payouts and any membership settlement. The portal verifies or records those events; it does not send bank transfers.
- Election opening sends in-app and queued email notices. Loan action emails have their own queue. Election email delivery requires EMAIL_USER, EMAIL_PASSWORD and APP_URL, plus the election worker for retries and larger batches. A deployed scheduler is not configured by the application itself.
### Scope of this guide
- This is a workflow description of current code, not an approved cooperative policy. Committee decisions still determine dividend allocation, office assignment, loan approval policy and any final membership settlement.
