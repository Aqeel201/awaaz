# Awaaz: Android voice assistant UI (design only)

An original Roman-Urdu voice assistant: say "Hey <name>" (default **"Hey Awaaz"**, renamable) to send WhatsApp messages, make calls and WhatsApp calls, send SMS, set alarms and reminders, open apps, search YouTube and Google, and ask questions.
Inspired by the flow of a TikTok demo, but this has its own brand: a warm ivory and teal/coral palette, an "Awaaz Orb" dot-sphere, the modes Madadgar/Dost/Sukoon/Josh, and the tabs Chat · Awaaz · Routines.

## Files
- `svg/`: one editable SVG per screen at 390×844. Text is real `<text>`, shapes are vectors, there are no raster images, and every layer is grouped with a named `id` (e.g. `confirm-sheet > btn-send`).
- `png/`: @2x PNG exports (780×1688).
- `overview.png`: board with all 26 screens.
- `design-system.png` and `svg/design-system.svg`: colours (light/dark), mode palettes, orb states, type scale, spacing/radii, components, and icon set.
- `icon/`: app icon (rounded square and round), SVG plus PNG at 512 and 1024.
- Font: Plus Jakarta Sans (OFL), bundled in `app/assets/fonts/`.


## Screens
| # | Screen | Themes |
|---|---|---|
| 01 | Splash | light, dark |
| 02 | Onboarding 1: "Bas boliye, kaam ho jayega" | light |
| 03 | Onboarding 2: "Apni zubaan mein baat karein" | light |
| 04 | Onboarding 3: "Aapka phone, aapka control" (privacy) | light |
| 05 | Permissions: mic, contacts, phone & SMS, accessibility, notifications | light |
| 06 | Name your assistant + choose a voice (Zara, Hamza, Noor, Rehan) | light |
| 07 | Wake-word training: "Hey Awaaz" ×3 | light |
| 08 | Home idle: orb, greeting, suggestions, mode switch, tabs | light, dark |
| 09 | Listening: live transcript, voice bars, stop/cancel | light, dark |
| 10 | Thinking: understood → contact found → drafting | light |
| 11 | Action confirm: "Ali ko WhatsApp … Bhej doon?" | light, dark |
| 12 | Action done: receipt, undo, next actions | light |
| 13 | Chat / history | light, dark |
| 14 | Command library ("Kya keh sakte hain") | light |
| 15 | Routines (workspaces) | light |
| 16 | Contact nicknames (Ammi, Abbu, Bhai…) | light |
| 17 | Settings | light, dark |
| 18 | Voice & language settings | light |
| 19 | Error / no internet (shows offline-capable actions) | light |
| 20 | Lock screen + floating bubble + overlay confirm | light |

## Tokens (short)
Primary teal `#0F9D8A` / dark `#2CC4AE` · Accent coral `#FF7A59` · Amber `#FFB547` · Bg `#FAF7F2` / dark `#0C1312` · Surface `#FFFFFF` / dark `#16211F` · Text `#14201F` / dark `#F1F5F4`.
Type: Display 32/800, H1 26/800, H2 20/700, Title 17/700, Body 15/500, Small 13/500, Caption 12/600. Radii 8/12/16/20/pill. 4-pt spacing.

## Figma import notes
Install the font first. Orb glows use SVG radial gradients, which Figma imports as gradient fills. The dot-sphere is a group of small circles, so flatten it if it feels heavy. Contact names and numbers are sample data.
