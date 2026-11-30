# SP Quotation Maker

A free quotation maker that runs entirely in your browser. Create professional quotations with line items, discount, VAT, validity dates and a live printable preview — no account, no sign-up, and nothing is uploaded anywhere.

**Live site:** https://spiamahmed69.github.io/sp-quotation-maker/

## Features

- Quotation form: business and client details, auto-generated quotation number (editable), quotation date, valid-until date (30 days by default)
- Line items with live per-line amounts, add/remove rows
- Totals: subtotal, discount (percentage or fixed amount), tax/VAT at a rate you enter, grand total — rounded to 2 decimal places
- Status: Draft / Sent / Accepted / Rejected, with "Expired" worked out honestly from the valid-until date against today's real date
- Three printable styles: Classic, Modern, Minimal
- Live preview styled like a real quotation, print / save-as-PDF via the browser
- Multiple quotations saved in localStorage: create, switch, duplicate, delete, search by client or number
- Export one quotation or all as JSON, import JSON backups, download a quotation as a standalone HTML file
- Currency: Bangladeshi Taka (৳) by default, with USD, EUR, GBP and INR as display options — the currency setting only changes the symbol shown; no live exchange rates are used

## Honesty notes

- The tax/VAT rate is entered by you. This tool uses no hard-coded "official" rate.
- The currency selector never converts amounts.
- No fake reviews, ratings or statistics anywhere on the site.

## Tech

HTML5 + CSS3 + Vanilla JavaScript (ES6+). No frameworks, no build step, no external requests for the core tool.

## Developer

Developed by **SP Siam Ahmed** — Full Stack Web Developer, CEO Nlith Agency.
Project by Nlith Agency — https://nlith-agency.netlify.app/

Part of the SP Siam Ahmed Projects programme (project 23 of 30).
