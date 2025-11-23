# Donut SMP Casino - Design Guidelines

## Design Approach: Donut-Themed Gaming Platform

Bright, fun donut-themed aesthetic with vibrant blue primary colors. A modern casino experience designed around the Donut SMP Minecraft community.

## Core Visual Strategy

**Donut Gaming Aesthetic**
- Dark backgrounds with bright blue accents for a fun, engaging feel
- Donut/orange accent colors (30° 95% 60%) paired with primary blue
- Card-based layouts with elevation effects
- Playful, friendly yet professional gaming interface

## Typography System

**Font Families:**
- Headings: Inter (700-800 weight) - bold, modern gaming feel
- Body: Inter (400-500 weight) - clean readability
- Numbers/Stats: JetBrains Mono - monospace for balances and odds

**Hierarchy:**
- Page titles: text-4xl to text-5xl, font-bold
- Section headers: text-2xl to text-3xl, font-bold
- Card titles: text-xl, font-semibold
- Body text: text-base
- Small labels: text-sm

## Color Palette

**Primary:** Bright Blue (210° 95% 55%)
- Used for: Primary buttons, main CTAs, sidebar highlights, links
- Dark variant for hover states

**Accent:** Donut Orange (30° 95% 60%)
- Used for: Secondary accents, highlights, deposits, special offers
- Complements the donut theme

**Semantic Colors:**
- Success/Wins: Gold-based
- Losses: Red-based
- Deposits: Green-based

## Layout System

**Spacing Primitives:** Use Tailwind units of 4, 6, 8, 12, and 16 for consistent rhythm
- Component padding: p-6 to p-8
- Section spacing: py-12 to py-16
- Card gaps: gap-6
- Element margins: m-4, mb-8

**Grid Strategy:**
- Dashboard: 2-column split (sidebar + main content) on desktop, stack on mobile
- Game cards: 2-column grid on desktop (lg:grid-cols-2), single column mobile
- Transaction history: Full-width table/list

## Component Library

**Navigation**
- Fixed sidebar (left) with logo, balance display, navigation links, and logout
- Width: w-64 on desktop, collapsible hamburger on mobile
- Active state indicators with blue primary color
- Balance widget at top showing current coins with icon

**Dashboard Cards**
- Elevated cards with border and subtle effects
- Each game (Coinflip, Blackjack) gets a featured card with:
  - Game icon/illustration
  - Quick stats (win rate, last outcome)
  - "Play Now" CTA button
  - Minimum bet display

**Game Interfaces**

*Coinflip:*
- Large centered coin animation area
- Bet amount input with preset chips
- Heads/Tails selection buttons (full width each option)
- Result display with animation
- Recent results ticker showing last 10 flips

*Blackjack:*
- Card table layout with dealer hand (top), player hand (bottom)
- Action buttons row: Hit, Stand, Double Down (disabled when appropriate)
- Bet placement before deal
- Running count of hand values
- Split deck visualization

**Balance & Transactions**
- Prominent balance display in header/sidebar with coin icon
- Transaction log table with columns: Date, Type (Deposit/Win/Loss), Amount, Balance After
- Color coding: deposits (green), wins (gold), losses (red)
- Pagination for history

**Deposit Section**
- Clear payment recipient display: Zyxify_
- Simple form for requesting deposits
- Account status showing current balance

**Forms & Inputs**
- Dark input fields with light borders
- Focused state: blue primary border glow
- Bet amount inputs with increment/decrement buttons
- Clear validation states

## Images & Icons

**Icons:** Use lucide-react for gaming icons (coins, cards, spades)
**Color Accents:** Donut-themed accents with blue and orange palette
**Decorative Elements:** Subtle grid patterns in backgrounds

## Animations

Use sparingly, focus on game interactions:
- Coinflip result animation
- Card dealing in Blackjack
- Balance counter updates (number increment animation)
- Button hover states with elevation
- NO excessive page transitions or scroll effects

## Accessibility

- High contrast text on dark backgrounds (white/light text on dark)
- Clickable areas minimum 44px
- Clear focus states on all interactive elements
- Semantic HTML for game states (aria-live for results)

## Key Page Structures

**Login/Register:** Centered form on dark background, simple and focused
**Dashboard:** Sidebar + 2-column game cards + transaction list below
**Game Pages:** Full-screen game interface with return to dashboard button
**Deposit:** Clear instructions with payment recipient displayed prominently
**Profile:** Balance history, win/loss stats, account settings in card layout

This design creates a fun, friendly gaming platform feel while maintaining clarity for balance tracking and game mechanics essential to the Donut SMP community.
