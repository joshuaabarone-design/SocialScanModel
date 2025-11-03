# Social Media Psychological Analysis Tool - Design Guidelines

## Design Approach

**Selected Approach:** Design System (Material Design principles) combined with modern dashboard patterns from Linear and Notion

**Justification:** This is a professional analysis tool requiring clear data visualization, credible presentation of psychological insights, and efficient information processing. The approach prioritizes usability, data clarity, and professional credibility over aesthetic experimentation.

**Key Design Principles:**
- Information clarity: Complex data presented in digestible formats
- Professional credibility: Clean, trustworthy interface for sensitive psychological analysis
- Efficient workflow: Streamlined process from input to insights
- Data hierarchy: Clear visual distinction between primary insights and supporting details

## Core Design Elements

### Typography

**Font Families:**
- Primary: Inter (via Google Fonts) - UI elements, body text, data labels
- Display: Space Grotesk (via Google Fonts) - Section headers, dashboard titles

**Hierarchy:**
- Page Titles: Space Grotesk, 36px (text-4xl), font-bold
- Section Headers: Space Grotesk, 24px (text-2xl), font-semibold
- Card Titles: Inter, 18px (text-lg), font-semibold
- Body Text: Inter, 16px (text-base), font-normal
- Labels/Metadata: Inter, 14px (text-sm), font-medium
- Small Text: Inter, 12px (text-xs), font-normal

### Layout System

**Spacing Primitives:** Tailwind units of 2, 4, 6, 8, and 12
- Micro spacing (within components): p-2, gap-2
- Standard spacing (component padding): p-4, p-6
- Section spacing: py-8, py-12
- Large gaps: gap-8, mb-12

**Grid System:**
- Dashboard layout: 12-column grid (grid-cols-12)
- Analysis cards: 3-column on desktop (lg:grid-cols-3), 2-column on tablet (md:grid-cols-2), single column on mobile
- Stat displays: 4-column on desktop (lg:grid-cols-4)

**Container Structure:**
- Max width: max-w-7xl for main content
- Sidebar width: w-64 (fixed navigation)
- Content area: flex-1 with p-8 padding

## Component Library

### Core UI Elements

**Input Components:**
- Profile Input Card: Large, centered card (max-w-2xl) with icon, heading, URL/username input field, analyze button, and example text
- Image Upload Zone: Dashed border drag-and-drop area with icon, primary text, secondary help text, and file browser button
- Search Bar: Full-width with icon prefix, rounded-lg, shadow-sm elevation

**Cards:**
- Analysis Result Cards: Rounded-xl, shadow-md, p-6 padding, hover elevation increase
- Insight Cards: Compact design with icon, metric value (text-3xl), label (text-sm), and trend indicator
- Personality Trait Cards: Horizontal layout with trait name, progress bar, percentage score

**Buttons:**
- Primary CTA: Rounded-lg, px-6 py-3, font-semibold, shadow-sm
- Secondary: Rounded-lg, px-4 py-2, border, font-medium
- Icon Buttons: Square (w-10 h-10), rounded-lg, centered icon

### Navigation

**Top Navigation Bar:**
- Fixed header (h-16) with logo left, navigation links center, user profile right
- Subtle bottom border for definition
- Sticky positioning (sticky top-0)

**Sidebar Navigation (Dashboard):**
- Fixed left sidebar with logo at top
- Vertical nav items with icons and labels
- Active state: Slightly different background treatment, border-l-4 accent
- Collapsible on mobile (hidden, slide-in drawer)

### Forms

**Analysis Input Form:**
- Generous spacing (space-y-6)
- Label above input pattern
- Input fields: h-12, rounded-lg, px-4, border
- Help text below inputs (text-sm, text-gray-600)
- Form sections with dividers (border-t with mt-8 pt-8)

### Data Displays

**Personality Dashboard:**
- Top stat row: 4 key metrics in grid (grid-cols-4)
- Main content area: 2-column split (lg:grid-cols-2 gap-8)
- Left column: Personality traits list with progress bars
- Right column: Behavioral insights cards

**Trait Progress Bars:**
- Container: h-3, rounded-full background
- Fill: h-full, rounded-full, transition-all duration-500
- Label row: flex justify-between mb-2

**Insight Categories:**
- Section headers with icon prefix
- Tag-based display for hobbies/interests (inline-flex flex-wrap gap-2)
- Tags: px-3 py-1, rounded-full, text-sm

**Analysis Report:**
- Full-page layout with header section
- Profile summary card at top (max-w-4xl, mx-auto)
- Tabbed sections for different analysis types
- Export button in header (PDF/JSON)

### Overlays

**Loading States:**
- Full-screen overlay with blur backdrop (backdrop-blur-sm)
- Centered spinner with status text
- Progress indicator for multi-step analysis

**Modal Dialogs:**
- Centered overlay (max-w-lg)
- Rounded-xl, shadow-2xl elevation
- Header with close button, content area (p-6), footer with actions
- Backdrop click to dismiss

**Toast Notifications:**
- Fixed position (top-4 right-4)
- Slide-in animation from right
- Icon, message, close button in horizontal layout
- Auto-dismiss after 5 seconds

## Page-Specific Layouts

### Landing Page (Pre-Authentication)

**Hero Section:**
- Full-width, min-h-screen with centered content
- Large heading (text-5xl lg:text-6xl)
- Subtitle (text-xl, max-w-2xl)
- Dual CTAs: "Get Started" primary + "View Demo" secondary
- Hero background: Subtle grid pattern overlay

**Features Section:**
- 3-column grid of feature cards
- Each card: Icon at top, heading, description, visual example
- py-20 section padding

**How It Works Section:**
- 4-step process displayed horizontally on desktop
- Step cards with number badge, title, description
- Connecting lines between steps (hidden on mobile)

**Use Cases Section:**
- 2-column layout with alternating image/text
- Individual analysis use case + Corporate analysis use case
- Screenshot mockups of dashboard

**Footer:**
- 4-column layout: Product links, Resources, Company, Social
- Newsletter signup form integrated
- Copyright and legal links at bottom

### Dashboard (Main Application)

**Layout Structure:**
- Sidebar navigation (w-64, fixed)
- Main content area (flex-1, ml-64 on desktop)
- Top bar with breadcrumbs, search, notifications, profile

**Analysis Input View:**
- Centered layout (max-w-4xl mx-auto)
- Large input card with tabs for "URL Analysis" and "Image Upload"
- Recent analyses list below (grid-cols-1)
- Empty state illustration when no analyses exist

**Results Dashboard:**
- Header with profile info (avatar, name/brand, social handle)
- Key metrics row (4 stats: Personality Type, Confidence Score, Images Analyzed, Last Updated)
- Main grid: 2/3 left column for detailed analysis, 1/3 right column for summary
- Personality radar chart in dedicated section
- Behavioral patterns as interactive tag cloud
- Hobbies/interests grid with icons
- Downloadable report section at bottom

**Analysis History:**
- Table layout with sortable columns
- Columns: Subject, Type, Date, Confidence, Actions
- Pagination controls at bottom
- Filters sidebar for date range, type, confidence level

## Icons

**Icon Library:** Heroicons (via CDN)

**Usage Patterns:**
- Navigation: 24px (w-6 h-6) outline icons
- Feature cards: 32px (w-8 h-8) outline icons
- Inline icons: 20px (w-5 h-5) solid icons
- Stat displays: 24px decorative icons with subtle background circle

## Images

**Hero Section Image:**
- Abstract visualization of personality analysis concept
- Position: Hero background with overlay gradient
- Style: Modern, tech-forward, showing data visualization or psychological concepts
- Placement: Full-width behind hero content

**Dashboard Screenshot:**
- Placement: "How It Works" and "Use Cases" sections
- Show actual analysis interface with sample personality data
- Position: Alternating left/right in use cases section

**Empty States:**
- Illustration for "No analyses yet" state
- Small decorative images in error states
- Icon-based graphics for feature highlights

## Animations

**Subtle Micro-interactions Only:**
- Card hover: Slight elevation increase (shadow transition)
- Button hover: Minimal scale (scale-[1.02])
- Progress bars: Smooth fill animation on load (transition-all duration-500)
- Page transitions: Simple fade (no elaborate animations)

**Loading States:**
- Skeleton screens for analysis results while loading
- Spinner for background processing
- Progress bar for multi-step analysis workflow