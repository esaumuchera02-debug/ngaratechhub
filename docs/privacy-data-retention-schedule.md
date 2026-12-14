# Ngara Tech Hub — proposed data retention schedule

**Draft for owner and Kenyan privacy/legal review — 14 December 2026**

Kenya's Data Protection (General) Regulations require a retention schedule with purposes, time limits, periodic review and actions after review. Section 23 of the Tax Procedures Act requires relevant tax records to be retained for five years from the end of the reporting period, subject to statutory exceptions and proceedings. See https://new.kenyalaw.org/akn/ke/act/2015/29/eng%402021-07-01/source#page=22. This schedule separates legal minimums from proposed operational periods; it is not yet an automated deletion policy.

| Data class | Purpose | Proposed retention / review | Action at end of period |
|---|---|---|---|
| Customer account profile and authentication metadata | Account login, order history and customer preferences | While account remains active; on verified closure, remove or anonymise non-required profile data within 30 days after checking linked obligations | Delete or anonymise profile; retain legally required order/accounting evidence separately |
| Orders, invoices, receipts, payment records and tax evidence | Contract, fulfilment, refunds, accounting and tax compliance | Tax records: at least five years from end of the relevant reporting period, longer where an amended assessment or proceeding requires it | Keep only fields needed for tax, audit, payment dispute and legal claims; restrict access |
| Product review moderation records | Publish/moderate reviews, detect abuse and verify purchase | Review while public; review private email/phone matching fields after 24 months or when no longer needed | Remove or anonymise private contact fields where verification/dispute need has ended; preserve public review only where lawful |
| Printing job metadata and quotations | Quote, produce, collect, resolve complaints and account for payments | 24 months after job completion/cancellation as an operational proposal; tax/invoice records remain on the statutory schedule | Delete or anonymise contact and specification fields no longer needed |
| Printing uploads / artwork / customer documents | Produce requested print job and resolve immediate quality issues | 30 days after collection/completion or cancellation as an operational proposal, unless customer asks for a shorter period or a dispute/legal hold requires retention | Permanently delete from primary storage and review backup expiry; document any legal hold |
| General enquiries | Respond to enquiry and maintain short-term service history | 12 months after last meaningful activity as an operational proposal | Delete or anonymise unless converted to an order or subject to a dispute |
| Marketing consent records | Prove opt-in/opt-out and suppress future messages | While consent is active and for a limited evidential period after withdrawal; proposed 24 months after withdrawal, subject to legal review | Retain minimal suppression evidence; delete excess contact details |
| Cookie preferences | Honour current browser choice | Browser-local while visitor retains site storage; no server-side profile is created by the current consent component | Visitor may clear through browser settings |
| OTPs, checkout verification tokens and rate-limit buckets | Secure one-time checkout verification and abuse prevention | Tokens until expiry/consumption; rate-limit data should be purged within 30 days | Delete expired token/rate-limit rows; never retain raw OTPs |
| Delivery quote cache | Reuse distance/fee quote without retaining raw address | Existing implementation clears entries older than 30 days; cache expires for reuse after 24 hours | Delete expired cache rows |
| Privacy-rights requests and action notes | Demonstrate handling of access, correction, deletion and objections | Proposed 6 years after closure or longer if a complaint/proceeding is active; confirm with counsel | Delete request details not needed for evidence; retain minimal closure/audit record |
| Security and application logs | Detect abuse, investigate incidents and protect service | Proposed 90 days unless incident/legal hold requires longer | Delete or aggregate/anonymise |

## Implementation status

- The website currently has a delivery-quote cache cleanup for entries older than 30 days.
- Checkout verification records have expiry/consumption logic; verify periodic cleanup of expired rows in the live database.
- Printing uploads are stored in a private bucket; a scheduled 30-day deletion process is **not** implemented by this schedule document.
- Account deletion is not automatic. The new privacy request workflow records requests and an admin action log; staff must verify identity, search relevant systems, document exceptions and execute approved deletion/anonymisation.
- The schedule above is proposed. The business owner must approve actual periods, confirm tax/accounting requirements, and implement/test scheduled cleanup before describing these periods as active policy.

## Periodic review checklist

At least every six months and after a material service/provider change:

1. Export tables, storage buckets and provider data categories.
2. Identify records whose purpose/retention period has ended.
3. Check legal holds, tax requirements, refunds, chargebacks and disputes.
4. Delete, anonymise or restrict records as appropriate.
5. Review backups and third-party processor retention.
6. Record the review date, responsible person, counts deleted/anonymised and exceptions.
