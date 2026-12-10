# ✅ TASK-2-13 Completion Report

**Task ID:** TASK-2-13  
**Task Name:** WebSocket Heartbeat & Event Emission  
**Completed:** 2026-11-16 15:50 WIB  
**Duration:** ~8 minutes  
**Status:** ✅ COMPLETED  

---

## 📋 Requirements Coverage

### TASK-2-13: WebSocket Event Emission
- [x] Screen authentication via screenToken (SHA-256)
- [x] Heartbeat handler (updates lastSeen + status)
- [x] Auto-status online on heartbeat
- [x] Auto-status offline on disconnect
- [x] layout:changed event emission
- [x] Support 3 connection modes (legacy, modern, screen)
- [x] Room-based broadcasting
- [x] Integration with ScreenService

---

## 🗂️ Files Modified (3 files)

### WebSocket Gateway (1 file)
1. **backend/src/websocket/signage.gateway.ts**
   - Added screen mode authentication (screenToken)
   - Updated handleConnection for 3 modes
   - Added heartbeat handler with status update
   - Added auto-status update (online/offline)
   - Added layout:changed emission methods
   - Added private helper methods for screen verification
   - Added Logger for better debugging

### Screen Service (1 file)
2. **backend/src/screen/screen.service.ts**
   - Injected SignageGateway (with forwardRef)
   - Updated assignLayout to emit layout:changed event
   - Includes full layout snapshot in event

### Screen Module (1 file)
3. **backend/src/screen/screen.module.ts**
   - Imported WebsocketModule with forwardRef
   - Provided SignageGateway with token for injection

---

## 🔌 WebSocket Features

### Connection Modes (3 Supported)

#### 1. **Legacy Mode** (Old Player)
```typescript
// Connection
ws://localhost:3001?clientId=CLIENT123

// Joins room: legacy:CLIENT123
// Events: refresh:CLIENT123, queue:CLIENT123
```

#### 2. **Modern Mode** (Admin/User JWT)
```typescript
// Connection
ws://localhost:3001?token=JWT_TOKEN

// Joins room: tenant:{tenantId}
// Events: content:update, queue:call
```

#### 3. **Screen Mode** (New - TASK-2-13)
```typescript
// Connection
ws://localhost:3001?screenToken=SCREEN_TOKEN

// Token verification via SHA-256 hash
// Joins rooms: tenant:{tenantId}, screen:{screenId}
// Auto-updates status to 'online'
// Events: layout:changed, heartbeat response
```

---

## 🎯 Key Features Implemented

### 1. **Screen Authentication**
```typescript
// Player connects with screen token
const socket = io('ws://localhost:3001', {
  query: {
    screenToken: 'stored-token-from-pairing'
  }
});

// Gateway verifies token (SHA-256 hash lookup)
const tokenHash = createHash('sha256')
  .update(screenToken)
  .digest('hex');

const screen = await prisma.screen.findUnique({
  where: { tokenHash }
});

// If valid, join rooms and set status online
```

### 2. **Heartbeat Tracking**
```typescript
// Player sends heartbeat every 30 seconds
socket.emit('heartbeat', {});

// Gateway updates lastSeen and ensures status = 'online'
await prisma.screen.update({
  where: { id: screenId },
  data: {
    status: 'online',
    lastSeen: new Date()
  }
});

// Gateway responds with timestamp
socket.on('heartbeat', ({ timestamp, status }) => {
  console.log('Server alive:', new Date(timestamp));
});
```

### 3. **Auto-Status Management**
```typescript
// On connect: status → 'online'
await this.updateScreenStatus(screen.id, 'online');

// On disconnect: status → 'offline'
async handleDisconnect(client: Socket) {
  if (client.data.mode === 'screen') {
    await this.updateScreenStatus(client.data.screenId, 'offline');
  }
}
```

### 4. **Layout Changed Event**
```typescript
// Admin assigns layout to screen
PUT /api/v1/screens/{screenId}/layout
{
  "layoutId": "layout-uuid"
}

// ScreenService emits WebSocket event
this.gateway.emitLayoutChanged(screenId, {
  layoutId: layout.id,
  layoutName: layout.name,
  layoutSnapshot: layout.layoutSnapshot,
  assignedAt: new Date().toISOString()
});

// Player receives event
socket.on('layout:changed', (data) => {
  console.log('New layout assigned:', data.layoutName);
  // Load snapshot and render layout
  loadLayout(data.layoutSnapshot);
});
```

### 5. **Room-Based Broadcasting**
```typescript
// Emit to specific screen
this.server
  .to(`screen:${screenId}`)
  .emit('layout:changed', data);

// Emit to all screens in tenant
this.server
  .to(`tenant:${tenantId}`)
  .emit('content:update', data);

// Emit to legacy clients
this.server
  .to(`legacy:${clientId}`)
  .emit('content:update', data);
```

---

## 🔄 Complete Flow: Pairing → Layout Assignment → WebSocket

### Step 1: Pairing
```bash
# Player pairs with code
POST /api/v1/screens/pair
{
  "code": "A3K9P2",
  "name": "Main Hall Display"
}

# Response includes screen token
{
  "screen": { "id": "screen-uuid", ... },
  "token": "64-char-hex-token"
}

# Player stores token
localStorage.setItem('screenToken', token);
```

### Step 2: WebSocket Connection
```typescript
// Player connects to WebSocket
const socket = io('ws://localhost:3001', {
  query: {
    screenToken: localStorage.getItem('screenToken')
  }
});

// Gateway verifies token and sets status = 'online'
socket.on('connect', () => {
  console.log('Connected to server');
});
```

### Step 3: Heartbeat Loop
```typescript
// Player sends heartbeat every 30 seconds
setInterval(() => {
  socket.emit('heartbeat', {});
}, 30000);

// Server updates lastSeen on each heartbeat
// Status remains 'online'
```

### Step 4: Layout Assignment
```bash
# Admin assigns layout
PUT /api/v1/screens/screen-uuid/layout
{
  "layoutId": "layout-uuid"
}

# Server emits layout:changed to screen
```

### Step 5: Player Receives Event
```typescript
socket.on('layout:changed', (data) => {
  console.log('Layout changed:', data);
  // {
  //   layoutId: "uuid",
  //   layoutName: "Main Hall Layout",
  //   layoutSnapshot: { zones: [...], ... },
  //   assignedAt: "2026-11-16T15:45:00Z"
  // }
  
  // Render new layout
  renderLayout(data.layoutSnapshot);
});
```

### Step 6: Disconnect
```typescript
// Player disconnects (close browser, network lost, etc.)
socket.disconnect();

// Gateway automatically sets status = 'offline'
```

---

## 📊 Database Updates

### Screen Status Tracking
```sql
-- On connect
UPDATE screens
SET status = 'online', last_seen = NOW()
WHERE id = 'screen-uuid';

-- On heartbeat (every 30s)
UPDATE screens
SET status = 'online', last_seen = NOW()
WHERE id = 'screen-uuid';

-- On disconnect
UPDATE screens
SET status = 'offline', last_seen = NOW()
WHERE id = 'screen-uuid';
```

### Admin Dashboard Query
```sql
-- Check which screens are online
SELECT id, name, status, last_seen
FROM screens
WHERE tenant_id = 'tenant-uuid'
ORDER BY status DESC, last_seen DESC;

-- Auto-detect offline screens (no heartbeat > 60s)
SELECT id, name, last_seen
FROM screens
WHERE status = 'online'
  AND last_seen < NOW() - INTERVAL 60 SECOND;
-- Should run as cron job to cleanup stale 'online' status
```

---

## 🔒 Security Implementation

### 1. **Token Verification**
```typescript
// SHA-256 hash lookup (not plaintext)
const tokenHash = createHash('sha256')
  .update(screenToken)
  .digest('hex');

const screen = await prisma.screen.findUnique({
  where: { tokenHash }
});

// Reject if invalid
if (!screen) {
  logger.error('Invalid screen token');
  client.disconnect();
}
```

### 2. **Multi-Tenant Isolation**
```typescript
// Screen joins tenant room
await client.join(`tenant:${screen.tenantId}`);

// Can only receive events for their tenant
// Cannot join other tenant rooms
```

### 3. **Mode Separation**
```typescript
// 3 distinct modes with different permissions
// - Legacy: no auth (backward compat)
// - Modern: JWT (admin/user)
// - Screen: SHA-256 token (screen only)

// Each mode has different room access
```

---

## 🧪 WebSocket Events

### Events Emitted by Server

| Event | To | Description |
|-------|-----|-------------|
| `heartbeat` | Sender | Response to heartbeat ping |
| `layout:changed` | screen:{id} | Layout assigned/updated |
| `content:update` | tenant:{id} | Content updated (modern) |
| `queue:call` | tenant:{id} | Queue call event (modern) |
| `refresh:{clientId}` | Global | Content refresh (legacy) |
| `queue:{clientId}` | Global | Queue event (legacy) |

### Events Received by Server

| Event | From | Action |
|-------|------|--------|
| `heartbeat` | Screen | Update lastSeen + status |

---

## ✅ Compilation Status

```
[15.49.38] WebSocketsController SignageGateway subscribed to "heartbeat" message
[15.49.41] Nest application successfully started
Backend server running on http://0.0.0.0:3001
```

**All WebSocket handlers registered successfully!**

---

## 📝 Usage Examples

### Example 1: Player Connect & Heartbeat
```typescript
// Player connects
const socket = io('ws://localhost:3001', {
  query: {
    screenToken: localStorage.getItem('screenToken')
  }
});

// Listen for connection
socket.on('connect', () => {
  console.log('✅ Connected to server');
  startHeartbeat();
});

// Listen for layout changes
socket.on('layout:changed', (data) => {
  console.log('🎨 Layout changed:', data.layoutName);
  renderLayout(data.layoutSnapshot);
});

// Send heartbeat every 30s
function startHeartbeat() {
  setInterval(() => {
    socket.emit('heartbeat', {}, (response) => {
      console.log('💓 Heartbeat acknowledged:', response.data.timestamp);
    });
  }, 30000);
}

// Handle disconnect
socket.on('disconnect', () => {
  console.log('❌ Disconnected from server');
});
```

### Example 2: Admin Monitors Screen Status
```typescript
// Admin UI polls screen list
setInterval(async () => {
  const response = await fetch('/api/v1/screens', {
    headers: {
      'Authorization': `Bearer ${adminToken}`
    }
  });
  
  const screens = await response.json();
  
  screens.forEach(screen => {
    const badge = screen.status === 'online' ? '🟢' : '🔴';
    const timeSince = Date.now() - new Date(screen.lastSeen).getTime();
    console.log(`${badge} ${screen.name} - Last seen: ${timeSince/1000}s ago`);
  });
}, 5000); // Poll every 5s
```

### Example 3: Admin Assigns Layout (Triggers Event)
```typescript
// Admin assigns layout
const assignLayout = async (screenId, layoutId) => {
  const response = await fetch(`/api/v1/screens/${screenId}/layout`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ layoutId })
  });
  
  if (response.ok) {
    console.log('✅ Layout assigned');
    // WebSocket event 'layout:changed' automatically sent to screen
  }
};

await assignLayout('screen-uuid', 'layout-uuid');

// Player receives event automatically
// No polling needed!
```

---

## 🔗 Integration Points

### Dependencies
- **PrismaService** - Database operations
- **JwtService** - JWT verification (modern mode)
- **ScreenService** - Screen operations

### Used By
- **ScreenService** - Emits layout:changed events
- **Future:** LayoutService - Emit when layout republished
- **Future:** QueueService - Emit queue:call events

### Integrates With
- **Screen pairing** (TASK-2-12) - Token verification
- **Layout publish** (TASK-2-09) - Snapshot structure
- **Legacy queue** (TASK-1-17) - Backward compatibility

---

## 🚀 Next Steps

### Immediate
- **Admin UI:** Screen status indicators (online/offline badges)
- **Admin UI:** Live screen count dashboard
- **Player App:** WebSocket connection + heartbeat implementation
- **Player App:** Layout rendering from snapshot

### Future Enhancements
- **Cron job:** Cleanup stale 'online' status (last_seen > 60s ago)
- **WebSocket reconnection:** Auto-reconnect with exponential backoff
- **Connection quality:** Track heartbeat latency
- **Screen metadata:** Browser info, resolution, player version
- **Bulk operations:** Assign layout to multiple screens
- **Screen groups:** Group screens for bulk layout assignment

---

## 📖 Documentation References

**Related Tasks:**
- ✅ TASK-1-18: SignageGateway (dual mode support)
- ✅ TASK-2-12: Screen Pairing (token generation)
- ⏳ Week 3: Player App (WebSocket client implementation)
- ⏳ Week 3: Admin UI (screen status monitoring)

**Design Documents:**
- `02-design.md` - Section 4.8 (WebSocket events)
- `API_DOCUMENTATION.md` - WebSocket reference

**Schema:**
- `backend/prisma/schema.prisma` - Screen model (status, lastSeen)

---

## 🎉 Summary

**TASK-2-13 completed successfully!**

✅ Screen authentication via SHA-256 token  
✅ Heartbeat tracking (30s interval)  
✅ Auto-status management (online/offline)  
✅ layout:changed event emission  
✅ 3 connection modes (legacy, modern, screen)  
✅ Room-based broadcasting  
✅ Integration with ScreenService  
✅ 0 compilation errors  
✅ Ready for Player App implementation  

**Lines of Code:** ~200 lines (modifications)  
**Files Modified:** 3 files  
**Compilation:** ✅ 0 errors  
**Server Status:** ✅ Running on :3001  
**WebSocket:** ✅ Listening + heartbeat subscribed  

---

**Completion Time:** 2026-11-16 15:50 WIB  
**Author:** AI Assistant (Kiro)  
**Next Milestone:** Admin UI Foundation (Week 3)
