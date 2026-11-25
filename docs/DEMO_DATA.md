# Residence OS — Demo Data

## Source of truth

`src/lib/mock/seed.ts` generates the initial dataset.  
`src/store/use-residence-store.ts` holds runtime state with Zustand `persist` → `localStorage` key `residence-os-ravenna-v4`.

## Inventory rules (must stay exact)

- **18** apartments (`apt-01` … `apt-18`)
- **36** rooms (2 per apartment)
- **44** beds
  - **28** single rooms → 28 beds
  - **8** twin rooms → 16 beds

Room mix: apartments 01–10 = 2 singles; 11–18 = 1 single + 1 twin.

## Store entities

| Entity | Notes |
|--------|-------|
| `property` | Via Marconi config + secretariat hours |
| `apartments` | Floor, label, status |
| `rooms` | `single` \| `twin`, apartmentId |
| `beds` | roomId, occupancy status |
| `applicants` | People in pipeline |
| `residents` | Current / recent residents |
| `applications` | Linked to applicants + preferred dates |
| `reservations` | Bed holds / offers |
| `contracts` | Linked resident + bed + dates + rent |
| `documents` | Contract PDFs, ID copies (mock) |
| `payments` | Rent, deposit, laundry — statuses derived |
| `conversations` / `messages` | Inbox threads |
| `maintenanceRequests` | Tickets with lifecycle status + comments |
| `stayChangeRequests` | Resident extension / departure proposals |
| `tasks` | Internal staff tasks |
| `announcements` | Resident-facing notices (`published` flag) |
| `notifications` | Per-role alerts |
| `activityLog` | Recent operational events |
| `integrations` | Demo / not configured / vendor unknown |
| `stayChangeRequests` | Extension / early departure requests |

## UI session fields

- `role`: `manager` \| `applicant` \| `resident`
- `locale`: `it` \| `en`
- `activeApplicantId` / `activeResidentId` — demo personas
- `resetDemoData()` — restores seed + clears drift

## Simulated inbound records

The integrations page can create shared records without a second copy of the same person:

| Action | Persona | Channel |
|--------|---------|---------|
| Website application | Lea Hoffmann (`lea.hoffmann@erasmus.demo`) | WordPress |
| Incoming email | Noah Berg (`noah.berg@demo.mail`) | Email |
| Resident inquiry | Active resident | Portal |

Repeating an action focuses the existing conversation instead of duplicating the person. Dates on Lea’s inquiry are extracted from the Erasmus message (February–June).

## Primary applicant demo persona

**Jonas Keller** (`apl-02`, application `app-02`) starts at `offer_sent` with bed `A07-1`.
Use the Applicant Portal to accept the offer, upload demo documents, submit deposit proof, acknowledge the contract, then complete check-in from Management (`/manage/applications`) to activate the linked resident account.

## Interconnection rules

- Occupied beds ↔ active contracts ↔ residents
- Applications may spawn reservations
- Payments reference contracts or laundry (standalone)
- Maintenance requests reference apartment/room and optionally resident
- Conversations reference applicant or resident participants
- Dashboard metrics **must** be computed from these arrays — never hardcode KPIs

## Naming

Fictional international student / young professional names. Italian addresses and euro amounts. Dates via ISO strings; format with `date-fns` in UI.
