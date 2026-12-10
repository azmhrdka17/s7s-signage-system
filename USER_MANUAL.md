# 📖 User Manual - S7S Digital Signage CMS

Panduan lengkap penggunaan sistem S7S Digital Signage untuk Admin, Content Manager, dan Operator.

---

## 👥 User Roles & Permissions

Sistem menggunakan **Role-Based Access Control (RBAC)** dengan 4 role default:

| Role | Permissions | Use Case |
|------|-------------|----------|
| **Super Admin** | All permissions (23) | System administrator, full access |
| **Admin** | User, Role, Layout, Screen, Media, Playlist, Audit management | Organization admin |
| **Content Manager** | Layout, Media, Playlist management | Content creation & publishing |
| **Operator** | Queue management only | Queue operator at counter |

---

## 🔐 Getting Started

### First Time Login

1. **Open Admin Panel**: https://admin.yourdomain.com
2. **Login dengan credentials default**:
   - Email: `admin@yourdomain.com`
   - Password: (provided by system administrator)
3. **Change Password** (required on first login):
   - Enter current password
   - Enter new strong password
   - Click "Save New Password"
4. **Dashboard appears** - You're logged in!

### Password Requirements
- Minimum 8 characters
- Must contain: uppercase, lowercase, number
- Cannot reuse recent passwords

---

## 🎨 Main Features

### 1️⃣ Dashboard

**URL**: `/cms`

**What You See**:
- **System Overview**: 5 stat cards showing:
  - Total users
  - Total layouts (published count)
  - Total screens (online count)
  - Media assets uploaded
  - Playlists (active count)
- **Quick Access**: Shortcuts to all main pages
- **Welcome Banner**: Quick action buttons

**Actions**:
- Click **Refresh** to update statistics
- Click stat cards to navigate to respective pages
- Use quick access shortcuts for fast navigation

---

### 2️⃣ User Management

**URL**: `/cms/users`

**Permission Required**: `user:read`

#### View Users
- **Search**: Type email or name in search box
- **Filter**: 
  - Status: All / Active / Inactive
  - Date range: Created from/to
- **Columns**: Name, Email, Roles, Status, Created Date

#### Add User
1. Click **"Add User"** button
2. Fill form:
   - **Full Name**: User's display name
   - **Email**: Must be unique, used for login
   - **Initial Password**: Temporary password
   - **Roles**: Select one or more roles (Ctrl+Click for multiple)
   - **☑ Require password change**: Force user to change password on first login
3. Click **"Create"**
4. ✅ User created, appears in list

**Best Practice**: Always check "Require password change" for new users

#### Edit User
1. Click **Edit** icon (pencil) on user row
2. Modify:
   - Name, email, or roles
   - Status: Activate/Deactivate
3. Click **"Save Changes"**

#### Reset Password
1. Click **"Reset Password"** on user
2. System generates temporary password
3. **Copy password** and share securely with user
4. User must change password on next login

#### Delete User
1. Click **Delete** icon (trash)
2. Confirm deletion
3. ⚠️ **Soft delete**: User marked as deleted, email blocked

---

### 3️⃣ Roles & Permissions

**URL**: `/cms/roles`

**Permission Required**: `role:read`

#### View Roles
- **System Roles**: Cannot be deleted (Super Admin, Admin, Content Manager, Operator)
- **Custom Roles**: Created by you
- **Columns**: Name, Type, Users, Permissions

#### Create Custom Role
1. Click **"Add Role"**
2. Fill:
   - **Name**: e.g., "Marketing Team"
   - **Description**: Role purpose
3. **Select Permissions**: Check boxes for desired permissions
   - **User**: Create/read/update/delete users
   - **Role**: Manage roles
   - **Layout**: Manage layouts
   - **Screen**: Manage screens
   - **Media**: Upload/manage media
   - **Playlist**: Manage playlists
   - **Audit**: View audit logs
   - **Setting**: Change settings
4. Click **"Create"**

#### Permission Categories
| Category | Permissions | Example Use |
|----------|-------------|-------------|
| `user:*` | Create, read, update, delete users | HR manager |
| `role:*` | Manage roles and permissions | Security admin |
| `layout:*` | Create/edit layouts and zones | Designer |
| `screen:*` | Pair and manage screens | IT support |
| `media:*` | Upload and manage media files | Content creator |
| `playlist:*` | Create and edit playlists | Content manager |
| `audit:*` | View audit logs | Compliance officer |
| `setting:*` | Change system settings | System admin |

---

### 4️⃣ Media Library

**URL**: `/cms/media`

**Permission Required**: `media:read`

#### Upload Media
1. Click **"Upload"** button
2. Select files:
   - **Images**: JPG, PNG, GIF, WebP (max 50MB)
   - **Videos**: MP4, WebM, MOV (max 50MB)
   - **Documents**: PDF (max 50MB)
3. Files upload automatically
4. ✅ Thumbnails appear in grid

**Drag & Drop**: Drag files directly to upload input

#### View Media
- **Grid Layout**: 2-6 columns based on screen size
- **Card Display**: Thumbnail, title, filename, size, type, date
- **Search**: Filter by title or filename
- **Filter**: All / Images / Videos / Documents

#### Preview Media
1. Click **"View"** icon on media card
2. Modal opens with:
   - **Image**: Full resolution preview
   - **Video**: Player with controls
   - **Document**: Info display (no inline preview)
3. Click **X** or outside modal to close

#### Delete Media
1. Click **"Delete"** icon (trash)
2. Confirm deletion
3. ⚠️ **Warning**: Cannot delete media used in playlists

**Best Practice**: Name files descriptively before upload (e.g., "promo-ramadan-2026.jpg")

---

### 5️⃣ Playlists

**URL**: `/cms/playlists`

**Permission Required**: `playlist:read`

#### Create Playlist
1. Click **"Create Playlist"**
2. Fill:
   - **Name**: e.g., "Morning Promo Loop"
   - **Description**: Optional details
   - **☑ Active**: Enable playlist
3. Click **"Create"**

#### Add Media Items
1. Click **PlayCircle** icon on playlist
2. Items modal opens
3. Click **"Add Media Item"**
4. Select:
   - **Media**: Choose from dropdown
   - **Duration**: Seconds to display (default: 10s)
5. Click **"Add Item"**
6. ✅ Item appears in list

**Duration Guide**:
- Images: 5-15 seconds
- Videos: Use actual video duration
- Documents: 10-30 seconds

#### Reorder Items
1. In items modal, use **Up/Down** arrows
2. Items reorder immediately
3. ✅ Play order updated

#### Remove Items
1. Click **Trash** icon on item
2. Confirm removal
3. Total duration auto-updates

#### Clone Playlist
1. Click **Copy** icon on playlist
2. ✅ Duplicate created with "(Copy)" suffix
3. Status set to Inactive (activate when ready)

**Use Case**: Clone to create seasonal variants (Ramadan, Christmas, New Year)

---

### 6️⃣ Layouts & Zones

**URL**: `/cms/layouts`

**Permission Required**: `layout:read`

#### Create Layout
1. Click **"Create Layout"**
2. Fill:
   - **Name**: e.g., "L-Shape Queue+Video"
   - **Resolution**: 1920x1080 (default) or custom
   - **Orientation**: Landscape/Portrait
3. Click **"Create"**

#### Visual Layout Editor
**URL**: `/cms/layouts/[id]/editor`

**Zone Configuration**:
1. Click **"Add Zone"**
2. Configure:
   - **Name**: e.g., "Video Area"
   - **Position** (X, Y): Percentage (0-100%)
   - **Size** (Width, Height): Percentage (0-100%)
   - **Z-Index**: Layer order (higher = front)
   - **Shape**: Rectangle / Circle
   - **Background**: Color, opacity
   - **Border**: Radius for rounded corners

3. **Assign Content**:
   - **Mode**: Playlist / Widget / Empty
   - **If Playlist**: Select playlist from dropdown
   - **If Widget**: 
     - Select widget type (DateTime, Weather, Queue, RunningText, Countdown)
     - Paste widget config (from Widget Configuration page)

4. Click **"Save Zone"**

**Canvas Preview**:
- 50% scale preview of layout
- Zones shown with borders
- Click zone to edit

#### Publish Layout
1. After configuring all zones
2. Click **"Publish Layout"**
3. ✅ Layout snapshot created
4. ✅ Assigned screens receive update via WebSocket

**Publishing Rules**:
- All zones must have playlist OR widget (not both, not empty)
- Published layouts cannot be deleted (unpublish first)

#### Templates
System includes 2 default templates:
1. **Fullscreen Single**: 1 zone covering entire screen
2. **L-Shape Queue+Video**: Video (66.67% left) + Queue (33.33% right, 50% height) + DateTime + Running Text

**Use Templates**: Clone template, modify zones, publish

---

### 7️⃣ Widget Configuration

**URL**: `/cms/widgets`

**Permission Required**: `layout:read`

#### Available Widgets

##### 1. DateTime Widget
**Use**: Display current date and time

**Configuration**:
- **format**: Date/time pattern (e.g., "EEEE, dd MMMM yyyy\nHH:mm:ss")
- **timezone**: IANA timezone (e.g., "Asia/Jakarta")
- **locale**: Display locale (e.g., "id-ID")

**Example**:
```json
{
  "format": "EEEE, dd MMMM yyyy\nHH:mm:ss",
  "timezone": "Asia/Jakarta",
  "locale": "id-ID"
}
```

##### 2. Weather Widget
**Use**: Show weather for location

**Configuration**:
- **location**: City name
- **latitude**: Coordinate
- **longitude**: Coordinate
- **unit**: Temperature unit ("C" or "F")
- **refreshIntervalSec**: Update frequency (min: 300)

**Example**:
```json
{
  "location": "Jakarta",
  "latitude": -6.2088,
  "longitude": 106.8456,
  "unit": "C",
  "refreshIntervalSec": 900
}
```

##### 3. Countdown Widget
**Use**: Countdown to event

**Configuration**:
- **title**: Event name (**required**)
- **targetIso**: Target date/time in ISO 8601 (**required**)
- **completedText**: Text when countdown finishes

**Example**:
```json
{
  "title": "Grand Opening",
  "targetIso": "2026-12-31T23:59:59+07:00",
  "completedText": "Event Started!"
}
```

##### 4. Queue Widget
**Use**: Display queue numbers

**Configuration**:
- **clientId**: Queue system identifier
- **slots**: Number of queue slots (1-10)
- **ttsEnabled**: Enable TTS announcements
- **ttsLang**: TTS language
- **backgroundColor**: BG color hex
- **highlightColor**: Active queue color
- **textColor**: Text color hex

**Example**:
```json
{
  "clientId": "DEFAULT",
  "slots": 5,
  "ttsEnabled": true,
  "ttsLang": "id-ID",
  "backgroundColor": "#720808",
  "highlightColor": "#FFD700",
  "textColor": "#FFFFFF"
}
```

##### 5. Running Text Widget
**Use**: Scrolling text ticker

**Configuration**:
- **text**: Text content
- **speed**: Scroll speed (pixels/sec)
- **fontSize**: Font size (pixels)
- **color**: Text color hex
- **backgroundColor**: BG color hex

**Example**:
```json
{
  "text": "Selamat datang di Digital Signage System",
  "speed": 50,
  "fontSize": 32,
  "color": "#FFFFFF",
  "backgroundColor": "#000000"
}
```

#### How to Use Widgets
1. Open Widget Configuration page
2. Click widget card (e.g., "DateTime")
3. Modal opens with:
   - **Left**: Form builder with all parameters
   - **Right**: Live JSON preview
4. Fill parameters or edit JSON directly
5. Click **"Copy"** to copy JSON
6. Go to Layout Editor → Edit Zone
7. Set `widgetType` = widget name (e.g., "datetime")
8. Paste JSON in `widgetConfig` field
9. Save zone

---

### 8️⃣ Screens & Pairing

**URL**: `/cms/screens`

**Permission Required**: `screen:read`

#### Pair New Screen
1. Click **"Generate Pairing Code"**
2. **6-character code** appears (valid 10 minutes)
3. On display device:
   - Open Web Player: https://player.yourdomain.com
   - Enter pairing code
   - Click "Pair Screen"
4. ✅ Screen appears in list with auto-generated name

#### Create Screen Manually
1. Click **"Create Screen"**
2. Fill:
   - **Name**: e.g., "Lobby TV 1"
   - **Code**: Unique identifier
   - **Group**: Organizational grouping (optional)
   - **Location**: Physical location (optional)
3. Click **"Create"**

#### Assign Layout
1. Click **"Edit"** on screen
2. Select layout from dropdown
3. Click **"Save"**
4. ✅ Screen receives layout via WebSocket

#### Screen Status
- **Online**: Green badge, heartbeat active (< 60s)
- **Warning**: Orange badge, heartbeat delayed (60-120s)
- **Offline**: Red badge, no heartbeat (> 120s)

#### Screen Metadata
- **Last Heartbeat**: Time since last ping
- **IP Address**: Network address (if available)
- **User Agent**: Browser/device info
- **Resolution**: Screen resolution

---

### 9️⃣ Audit Logs

**URL**: `/cms/audit-logs`

**Permission Required**: `audit:read`

#### View Audit Logs
- **Table Display**: Timestamp, Actor, Action, Resource, Target, IP
- **Pagination**: 50 entries per page
- **Search & Filter**:
  - **Actor**: User email
  - **Action**: CREATE, UPDATE, DELETE, LOGIN, LOGOUT
  - **Resource**: User, Role, Layout, Screen, Media, Playlist, Setting
  - **Date Range**: From/to dates

#### View Details
1. Click **"Details"** on log entry
2. Modal shows:
   - Full timestamp
   - Actor (user or SYSTEM)
   - Action type (color-coded badge)
   - Resource type
   - Resource ID
   - IP address
   - **Change Details**: JSON diff of before/after values

#### Action Color Coding
- **Green**: CREATE (new record)
- **Blue**: UPDATE (modification)
- **Red**: DELETE (removal)
- **Purple**: LOGIN (authentication)
- **Gray**: LOGOUT (session end)

**Use Cases**:
- **Security Audit**: Track login attempts
- **Change Tracking**: Who changed what and when
- **Troubleshooting**: Trace issues to specific actions
- **Compliance**: Generate audit reports

---

### 🔟 Settings

**URL**: `/cms/settings`

**Permission Required**: `setting:read`

#### System Settings
- **Global Settings**: Apply to all tenants
- **Tenant Settings**: Override for specific tenant

**Available Settings**:
- `app.name`: Application display name
- `locale.default`: Default UI locale (id | en)
- `player.heartbeat_interval_sec`: Player ping interval
- `player.warning_threshold_sec`: Warning threshold
- `player.offline_threshold_sec`: Offline threshold
- `pairing.code_expiry_sec`: Pairing code validity
- `media.max_file_size_mb`: Upload size limit
- `alert.offline_minutes`: Alert trigger time

#### Edit Setting
1. Click on setting row
2. Modify value
3. Click **"Save"**
4. ✅ Setting updated, cache reloaded

---

## 🎮 Queue Operator Guide

**URL**: `/operator`

**For**: Counter operators calling queue numbers

### Interface
- **5 Queue Slots** (Loket 1-5)
- Each slot shows:
  - Loket name
  - Current queue number
  - Action buttons

### Call Next Number
1. Click **"Panggil Berikutnya"**
2. ✅ Number auto-increments (A001 → A002)
3. ✅ All displays update via WebSocket
4. ✅ TTS announcement plays on screens

### Call Specific Number
1. Enter number in manual input (e.g., "B025")
2. Click **"Panggil"**
3. ✅ Number updates
4. ✅ TTS calls specific number

### Recall Current Number
1. Click **"Panggil Ulang"**
2. ✅ Same number announced again
3. Use when patient didn't hear

### Number Format
- **Format**: Letter + 3 digits (e.g., A001, B025, C100)
- **Valid**: A-Z followed by 001-999
- **TTS**: Speaks letter + individual digits

---

## 🖥️ Web Player Guide

**URL**: https://player.yourdomain.com

**For**: Display on TV screens

### First Time Setup
1. Open URL on display device (browser fullscreen)
2. Enter pairing code from admin panel
3. Click "Pair Screen"
4. ✅ Configuration loads
5. Press **F11** for fullscreen

### Display Layout
Player renders layout with assigned zones:
- **Video Zone**: Auto-play, looping playlist
- **Image Slideshow**: 5-second transitions
- **Queue Boxes**: Real-time queue numbers
- **Running Text**: Scrolling ticker
- **DateTime**: Live clock
- **Schedule Table**: Doctor/service schedule
- **Weather**: Current conditions

### Real-time Updates
- **Content**: Updates when layout published (no reload)
- **Queue**: Updates when operator calls number
- **TTS**: Speaks queue announcements automatically

### Offline Support
- **Last Config Cached**: Works if internet drops
- **Auto-Reconnect**: Reconnects when internet restores
- **Local Storage**: Remembers last state

---

## 🚨 Troubleshooting

### Cannot Login
- **Check**: Email and password correct
- **Reset**: Ask admin to reset your password
- **Account**: Verify account is Active (not Inactive)

### Upload Failed
- **File Size**: Check file under 50MB
- **Format**: Verify JPG/PNG/MP4/WebM/MOV/PDF
- **Network**: Check internet connection
- **Retry**: Try uploading again

### Layout Not Publishing
- **Zones**: Verify all zones have playlist OR widget
- **Validation**: Check error messages
- **Permissions**: Ensure you have `layout:update`

### Screen Offline
- **Power**: Check TV/display is on
- **Network**: Verify device connected to internet
- **Browser**: Check browser still running (not closed)
- **Heartbeat**: Wait 2 minutes for status update

### Queue Not Updating
- **WebSocket**: Check browser console for errors
- **Backend**: Verify backend server running
- **Operator**: Confirm operator called number
- **Player**: Check player connected (green status)

---

## 📞 Support

### Common Issues

**Q: Forgot my password**  
A: Ask admin to reset via Users → Reset Password

**Q: Don't have permission to access page**  
A: Contact admin to update your role permissions

**Q: Media not appearing in playlist dropdown**  
A: Refresh page, verify media upload completed

**Q: Screen status showing offline**  
A: Wait 2 minutes, check player device internet connection

**Q: TTS not speaking on player**  
A: Check browser volume, verify ttsEnabled=true in widget config

**Q: Changes not reflecting on screen**  
A: Click "Publish Layout" to push updates

---

## ✅ Best Practices

### For Admins
- ✅ Change default admin password immediately
- ✅ Create separate accounts per user (don't share)
- ✅ Assign minimal required permissions
- ✅ Review audit logs regularly
- ✅ Backup database daily
- ✅ Test changes in draft before publishing

### For Content Managers
- ✅ Name files descriptively before upload
- ✅ Optimize images/videos before upload (size/quality)
- ✅ Test playlists on player before assigning to screens
- ✅ Use templates to maintain consistent layouts
- ✅ Clone layouts instead of recreating from scratch
- ✅ Document widget configs (save JSON files)

### For Operators
- ✅ Call numbers sequentially when possible
- ✅ Use "Panggil Ulang" if patient doesn't respond
- ✅ Verify correct loket before calling
- ✅ Report technical issues to IT immediately
- ✅ Keep browser window open and fullscreen

---

**📖 End of User Manual**

For technical documentation, see:
- **DEPLOYMENT.md**: Production deployment guide
- **API_DOCUMENTATION.md**: API reference
- **TESTING.md**: Testing procedures

**🆘 Need Help?** Contact your system administrator or IT support team.
