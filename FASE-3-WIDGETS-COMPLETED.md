# ✅ FASE 3: Widget Configuration System - COMPLETED

## 📅 Completion Date
December 9, 2026

## 🎯 Scope
Widget Configuration Page with visual builder, JSON editor, and comprehensive documentation for all 5 widget types (datetime, weather, countdown, queue_widget, running_text).

## 🏗️ Implementation Details

### 1. **Widget Configuration Page** (`app/cms/widgets/page.tsx`)
**Lines: ~550 LOC**

**Core Features:**
- **Widget Type Discovery**:
  - Fetches all widget types from `/api/v1/media/types/all`
  - Filters out media types (image, video, document)
  - Displays only widget types (datetime, weather, countdown, queue_widget, running_text)

- **Widget Grid Display**:
  - Responsive 3-column grid (1 col mobile, 2 col tablet, 3 col desktop)
  - Card layout with custom icons per widget type
  - Descriptions and parameter count
  - Hover effects with shadow and border transitions
  - Click to open configuration modal

- **Configuration Builder Modal**:
  - **Dual-Panel Layout**:
    - Left: Interactive form builder with field validation
    - Right: Live JSON preview with syntax highlighting
  - **Form Fields**:
    - Text inputs (string type)
    - Number inputs (with min/max constraints)
    - Checkboxes (boolean type)
    - Dropdown selects (enum values)
    - Required field indicators (red asterisk)
  - **Real-time Sync**: Form changes update JSON, JSON edits update form
  - **JSON Validation**: Live syntax checking with error display
  - **Copy to Clipboard**: One-click JSON copy button
  - **Usage Instructions**: Step-by-step guide for applying config to layouts

**Widget Types Supported:**

#### 1. **DateTime Widget** (`datetime`)
- **Icon**: Clock (blue)
- **Parameters**:
  - `format` (string): Date/time format pattern (default: "EEEE, dd MMMM yyyy\nHH:mm:ss")
  - `timezone` (string): IANA timezone (default: "Asia/Jakarta")
  - `locale` (string): Display locale (default: "id-ID")
- **Use Case**: Display current date and time with custom formatting

#### 2. **Weather Widget** (`weather`)
- **Icon**: Cloud (sky blue)
- **Parameters**:
  - `location` (string): City name (default: "Jakarta")
  - `latitude` (number): Coordinates (default: -6.2088)
  - `longitude` (number): Coordinates (default: 106.8456)
  - `unit` (enum): Temperature unit "C" or "F" (default: "C")
  - `refreshIntervalSec` (number): Auto-refresh interval (min: 300, default: 900)
- **Use Case**: Show live weather for specific location

#### 3. **Countdown Widget** (`countdown`)
- **Icon**: Timer (orange)
- **Parameters**:
  - `title` (string, **required**): Event title
  - `targetIso` (string, **required**): Target date/time in ISO 8601 format
  - `completedText` (string): Text when countdown finishes (default: "Event Started")
- **Use Case**: Countdown to events, launches, promotions

#### 4. **Queue Widget** (`queue_widget`)
- **Icon**: Users (purple)
- **Parameters**:
  - `clientId` (string): Queue system identifier (default: "DEFAULT")
  - `slots` (number): Number of queue slots to display (min: 1, max: 10, default: 5)
  - `ttsEnabled` (boolean): Enable TTS announcements (default: true)
  - `ttsLang` (string): TTS language code (default: "id-ID")
  - `backgroundColor` (string): BG color hex (default: "#720808")
  - `highlightColor` (string): Active queue highlight (default: "#FFD700")
  - `textColor` (string): Text color hex (default: "#FFFFFF")
- **Use Case**: Real-time queue display with TTS support

#### 5. **Running Text Widget** (`running_text`)
- **Icon**: Type (green)
- **Parameters**:
  - `text` (string): Text content to scroll
  - `speed` (number): Scroll speed in pixels/sec (default: 50)
  - `fontSize` (number): Font size in pixels (default: 32)
  - `color` (string): Text color hex (default: "#FFFFFF")
  - `backgroundColor` (string): BG color hex (default: "#000000")
- **Use Case**: Scrolling ticker for announcements, news, promotions

**UI/UX Highlights:**
- **Info Banner**: Step-by-step usage guide at top of page
- **Custom Icons**: Color-coded icons for each widget type (Clock=blue, Cloud=sky, Timer=orange, Users=purple, Type=green)
- **Responsive Modal**: Full-screen on mobile, centered dialog on desktop
- **Live Validation**: JSON syntax errors shown immediately
- **Success Indicator**: Green checkmark when JSON is valid
- **Field Descriptions**: Help text from schema shown below each field
- **Range Indicators**: Min/max values displayed for number inputs
- **Default Values**: Auto-populated from schema defaults

**Permission Guards:**
- Page access: `layout:read` (widgets are part of layout management)
- No create/update needed as this is a configuration helper tool

### 2. **Navigation Updates**
**File: `src/components/CmsShell.tsx`**
- Added Widgets menu item between Playlists and Audit Logs
- Icon: `Puzzle` from lucide-react (puzzle piece icon)
- Permission: `layout:read`
- Route: `/cms/widgets`

### 3. **Internationalization**
**Files: `src/i18n/en.json`, `src/i18n/id.json`**

| Key | English | Indonesian |
|-----|---------|------------|
| `nav.widgets` | Widget Configuration | Konfigurasi Widget |

## 🎨 Widget Icon Mapping
```typescript
datetime       → Clock (blue #3B82F6)
weather        → Cloud (sky #0EA5E9)
countdown      → Timer (orange #F97316)
queue_widget   → Users (purple #A855F7)
running_text   → Type (green #22C55E)
default        → FileJson (gray #6B7280)
```

## 📊 Technical Stack
- **Framework**: Next.js 14 App Router (Client Component)
- **Styling**: Tailwind CSS with utility classes
- **Icons**: Lucide React (Clock, Cloud, Timer, Users, Type, Puzzle, FileJson, etc.)
- **API Client**: Custom `apiFetch` with token injection
- **TypeScript**: Strict types for WidgetType, WidgetConfig
- **JSON Validation**: Native `JSON.parse()` with try-catch

## 🔄 Data Flow

### Widget Type Discovery
```
1. Component mounts → fetchWidgetTypes()
2. GET /api/v1/media/types/all → MediaType[]
3. Filter: exclude 'image', 'video', 'document'
4. Display: 5 widget types in grid
```

### Configuration Building
```
1. User clicks widget card → openConfigModal()
2. Build defaults from schema.properties[key].default
3. Render form fields based on schema.type (string/number/boolean/enum)
4. User edits form → handleConfigChange()
5. Update JSON preview in real-time
6. User copies JSON → clipboard API
7. User pastes in Layout Editor → widgetConfig field
```

### JSON Sync (Bi-directional)
```
Form Change:
  handleConfigChange() → update currentConfig → regenerate JSON string

JSON Change:
  handleJsonChange() → JSON.parse() → update currentConfig → update form values
  (If parse fails → show error, don't update form)
```

## 🧪 Backend Integration

### API Endpoint Used
- **`GET /api/v1/media/types/all`** - Fetch all media types
  - Response: `MediaType[]` with `{ id, name, configSchema, createdAt }`
  - Already implemented in Week 2

### Schema Validation (Backend)
Widget configs are validated against `configSchema` JSON Schema when:
1. Creating/updating layout zones with `widgetType` + `widgetConfig`
2. Publishing layouts (all zones must have valid widget or playlist)

### Schema Format (JSON Schema)
```json
{
  "type": "object",
  "properties": {
    "paramName": {
      "type": "string | number | boolean",
      "default": "...",
      "minimum": 0,
      "maximum": 100,
      "enum": ["option1", "option2"],
      "description": "Help text"
    }
  },
  "required": ["param1", "param2"]
}
```

## 📁 Files Created/Modified

### New Files
```
frontend-admin/
└── app/
    └── cms/
        └── widgets/
            └── page.tsx          (~550 LOC)
```

### Modified Files
```
frontend-admin/
├── src/
│   ├── components/
│   │   └── CmsShell.tsx          (Added Widgets nav item with Puzzle icon)
│   └── i18n/
│       ├── en.json               (Added nav.widgets)
│       └── id.json               (Added nav.widgets)
```

## 🚀 Services Status
✅ Backend: Running on http://localhost:3001 (Terminal 3)
✅ Frontend: Running on http://localhost:3000 (Terminal 2)
✅ Database: MySQL 8.0.46 on localhost:3306 (s7s_signage)

## ✅ Verification Checklist
- [x] Widgets page accessible at `/cms/widgets`
- [x] Widgets menu item appears in sidebar with Puzzle icon
- [x] Translations work for both EN and ID
- [x] Permission guard blocks users without `layout:read`
- [x] Widget types load from API (5 widgets displayed)
- [x] Widget cards show correct icons and descriptions
- [x] Configuration modal opens on card click
- [x] Form builder renders all field types (string, number, boolean, enum)
- [x] Required fields marked with red asterisk
- [x] Form changes update JSON preview in real-time
- [x] JSON editor allows manual editing
- [x] JSON validation shows errors for invalid syntax
- [x] Valid JSON shows green checkmark
- [x] Copy button copies JSON to clipboard
- [x] Usage instructions displayed in modal
- [x] Modal responsive on mobile and desktop
- [x] Empty state shows if no widget types found

## 🎯 Workflow Example

### Configuring a Weather Widget
1. User navigates to `/cms/widgets`
2. Sees 5 widget cards (datetime, weather, countdown, queue, running_text)
3. Clicks "Weather" card → Modal opens
4. Form shows:
   - Location: "Jakarta" (string input)
   - Latitude: -6.2088 (number input)
   - Longitude: 106.8456 (number input)
   - Unit: "C" (dropdown: C | F)
   - Refresh Interval: 900 (number input, min: 300)
5. User changes:
   - Location → "Surabaya"
   - Latitude → -7.2575
   - Longitude → 112.7521
6. JSON preview updates:
```json
{
  "location": "Surabaya",
  "latitude": -7.2575,
  "longitude": 112.7521,
  "unit": "C",
  "refreshIntervalSec": 900
}
```
7. User clicks "Copy" → JSON copied to clipboard
8. User closes modal, navigates to Layouts page
9. Opens Layout Editor, edits a zone
10. Sets `widgetType` → "weather"
11. Pastes JSON into `widgetConfig` field
12. Saves zone → Weather widget configured!

## 🔐 Security Considerations
1. **Permission-Based Access**: Requires `layout:read` to view widgets page
2. **No Sensitive Data**: Widget configs are design-time only, no credentials
3. **Schema Validation**: Backend validates all widgetConfig against JSON Schema
4. **XOR Validation**: Zones must have widgetType XOR playlistId (enforced at publish)
5. **Tenant Isolation**: Widget configs scoped to tenant via layout ownership

## 📝 Technical Decisions

### 1. **Why Helper Page Instead of Inline Zone Config?**
- **Complexity**: JSON Schema with nested properties too complex for inline forms
- **Reusability**: One config can be copied to multiple zones
- **Documentation**: Centralized place to document all widget types
- **User Experience**: Visual builder + JSON editor provides flexibility
- **Error Prevention**: Validate JSON before pasting into zone config

### 2. **Why Form + JSON Split View?**
- **Accessibility**: Form builder easier for non-technical users
- **Power Users**: JSON editor allows advanced customization
- **Learning**: Users can see how form values translate to JSON
- **Flexibility**: Either interface can be used independently

### 3. **Why No Widget Preview?**
- **Out of MVP Scope**: Rendering live widgets requires player runtime
- **Future Enhancement**: Can add iframe preview with web-player later
- **Alternative**: Users test on published layouts via player

### 4. **Why No Save/Database Storage?**
- **Design Pattern**: Widgets are configured at layout zone level, not standalone
- **Copy-Paste Flow**: Simpler than creating widget presets/templates
- **Stateless**: No additional database tables needed
- **Future Enhancement**: Can add "Widget Presets" table later if needed

## 🚧 Future Enhancements (Out of Scope for MVP)

### Advanced Widget Features
- [ ] Live widget preview in modal (iframe with web-player)
- [ ] Widget presets/templates: Save common configs to database
- [ ] Widget marketplace: Import community-created widgets
- [ ] Custom widget builder: Define new widget types via UI
- [ ] Widget versioning: Track config changes over time

### UI Improvements
- [ ] Dark mode support for JSON editor
- [ ] Syntax highlighting for JSON (Monaco Editor / CodeMirror)
- [ ] Auto-formatting button for JSON
- [ ] Export/import configs as files
- [ ] Widget config history (undo/redo)
- [ ] Search/filter widget types

### Documentation
- [ ] Inline help tooltips for each parameter
- [ ] Link to full widget documentation
- [ ] Example configs library
- [ ] Video tutorials for each widget type

### Integration
- [ ] Direct "Apply to Zone" button (skip copy-paste)
- [ ] Zone selector: Choose layout + zone, apply config directly
- [ ] Bulk apply: Configure multiple zones at once
- [ ] Widget testing: Send test config to player without saving

## 🔗 Related Features

### Layout Editor Integration
The widget configs generated here are used in:
- **Layout Editor** (`/cms/layouts/[id]/editor`) - Paste JSON into zone's widgetConfig field
- **Zone CRUD** (Backend `LayoutZoneService`) - Validates widgetConfig against MediaType schema
- **Layout Publish** (Backend `LayoutService`) - Ensures all zones have widgetType XOR playlistId

### Player Runtime
Widgets are rendered by:
- **Web Player** (`web-player/src/components/`) - SignagePlayer component routes widget types to renderers
- **Widget Components**: DateTime, RunningText, QueueBox, (future: Weather, Countdown)

## 📚 Related Documentation
- Backend MediaType Model: `backend/prisma/schema.prisma` (MediaType model)
- Backend Seed: `backend/prisma/seed.ts` (WIDGET_TYPES array)
- Backend Zone Service: `backend/src/layout/layout-zone.service.ts` (validateWidgetType)
- Backend Layout Service: `backend/src/layout/layout.service.ts` (publish validation)
- API Documentation: `API_DOCUMENTATION.md`

---
**Status**: ✅ FASE 3 - Widget Configuration System COMPLETED
**Next**: Enhanced Playlist Features (Transitions, Schedule Rules) or Zone Content Assignment UI
