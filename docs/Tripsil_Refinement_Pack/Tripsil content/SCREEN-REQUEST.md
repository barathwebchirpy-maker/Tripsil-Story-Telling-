# Tripsil 2.0 — app screens needed for the website

**For:** the Tripsil product team
**Why:** the new homepage shows seven feature boards built from real app screens. Seven of the 11 screenshots supplied so far are in use. The screens below are still missing, so those parts of the site currently show screens reconstructed from the feature list, which may not match the real app exactly.

## How to capture (please read first)

1. **Use a demo account, not a personal one.** Create a group with four members named **Arun, Priya, Kavin and Nila**, the same friends the website's story uses. No real names, @handles, phone numbers, profile photos or links.
2. **Currency: US dollars ($)** where you can choose. If the app only shows ₹, that's fine; just keep it consistent.
3. **Photos:** use photos you own or have rights to (no faces of real people unless they've agreed).
4. **Format:** iPhone screen recordings or screenshots taken **on the device**, sent as the original files (PNG). **Please don't send them through WhatsApp**: it compresses them, and the current ones are too blurry to read at board size. Figma exports at 2× or 3× are even better.
5. **Clean screens:** no keyboard open (unless the screen is about typing), no notifications, no screenshot toolbars, normal status bar.
6. **Naming:** use the codes below, for example `B04-03-split-methods.png`.

## The list

### Board 02 — Trip Planner ("Every destination. One itinerary.")
| Code | Screen | Must show |
|---|---|---|
| B02-01 | Home with trips | Home with at least one **upcoming** and one **recent** trip (not the empty "Plan your next trip" state) |
| B02-02 | Create Trip form | Trip name, dates, solo/group choice filled in |
| B02-03 | Destination search | Typing a place, with the autocomplete suggestions list open |
| B02-04 | Multi-destination trip | A trip with 2+ destinations |
| B02-05 | Day-by-day itinerary | A day view with a flight, a hotel, transport and an activity |
| B02-06 | Add itinerary item | The item-type picker (flight / hotel / transport / activity / meeting / custom) |
| B02-07 | Nearby places | Nearby places or "explore" results for a destination |
| B02-08 | Invite companions | The invite screen, with Arun, Priya, Kavin and Nila joined |

### Board 03 — Trip Organization ("Less to remember. More to experience.") — **highest priority: nothing exists yet**
| Code | Screen | Must show |
|---|---|---|
| B03-01 | Task list | Several tasks, some assigned to different friends |
| B03-02 | Assign a task | Choosing who a task belongs to |
| B03-03 | My tasks vs others' tasks | The view that separates your tasks from other people's |
| B03-04 | Trip notes | A note with text and a useful link |
| B03-05 | Attachments | A file (e.g. ticket PDF) attached to an itinerary item, task or note |
| B03-06 | Offline itinerary | The saved itinerary opened with the phone offline (airplane mode), showing whatever offline indicator the app has |

### Board 04 — Split Expenses ("Split bills, not friendships.")
| Code | Screen | Must show |
|---|---|---|
| B04-01 | Add expense | Amount, description, date |
| B04-02 | Payer & participants | Choosing who paid and who's included |
| B04-03 | Split methods | Equal / percentage / custom amounts options (whichever the app supports) |
| B04-04 | Multiple payers | An expense paid by two people, if supported |
| B04-05 | Receipt | An expense with a receipt photo attached |
| B04-06 | Who owes whom | Balances for a group, ideally the story example: $120 dinner paid by Arun, others owe $30 each |
| B04-07 | Settle up | The screen where a settlement is **recorded** (and its confirmation) |
| B04-08 | Multi-currency | Totals or balances shown in more than one currency, if supported |
| B04-09 | Everyday group | A standalone expense group with **no trip** (e.g. "Flat 4B" for rent and groceries) |
| B04-10 | Direct expense | An expense with one person directly, no group or trip |

### Board 05 — Photo Sharing ("Your memories deserve more than a group chat.")
| Code | Screen | Must show |
|---|---|---|
| B05-01 | Trip album | An album linked to a trip, with photos from several friends |
| B05-02 | Standalone album | An album not linked to any trip (e.g. a birthday) |
| B05-03 | Create album | The create-album flow |
| B05-04 | Choose who can see | Selecting which people an album or photo is shared with |
| B05-05 | Upload | Adding photos (upload in progress or picker) |
| B05-06 | Photo viewer | One photo opened full size / zoomed |

### Board 06 — Chat ("Stay connected, wherever life takes you.")
| Code | Screen | Must show |
|---|---|---|
| B06-01 | Group chat | A group conversation between the four friends, a few messages |
| B06-02 | Direct chat | A one-to-one conversation |
| B06-03 | Trip chat | The chat opened from inside a trip |
| B06-04 | Expense / album chat | A conversation opened from an expense or an album, if supported |
| B06-05 | Unread | The chat list with unread indicators |
| B06-06 | Message actions | Long-press menu with edit / copy / delete |

### Board 07 — Beyond the Trip ("Not just for trips. For life together.")
Covered mostly by **B04-09, B04-10, B05-02 and B06-02** above. Plus:
| Code | Screen | Must show |
|---|---|---|
| B07-01 | Everyday expenses | Coffee, groceries or rent expenses in a non-trip group |

### Brand files
| Code | File |
|---|---|
| BR-01 | Official logo as SVG |
| BR-02 | App icon (1024 × 1024 PNG) |
| BR-03 | Official App Store and Google Play badge files |

## Also needed: a yes/no on the current screenshots
The 11 screenshots already supplied contain personal photos (beach/gallery photos and trip cover photos) and an account's balances. Please confirm whether these can be shown publicly, or replace them with demo-account versions (B02-01 and B04-06 cover most of them).

## Where to put the files
Drop them into `docs/Tripsil_Refinement_Pack/Tripsil content/Tripsil Screenshots/new/` (or send them as one ZIP). They get cropped, cleaned and placed onto the boards; each board's reconstructed screens are corrected to match the real ones as soon as its files arrive.
