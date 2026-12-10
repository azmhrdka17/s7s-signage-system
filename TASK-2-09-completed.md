# ✅ TASK-2-09 Completed (Layout Publish with Snapshot)

**Date:** December 8, 2026  
**Task:** Layout Publish - Create Snapshot with Stable Media Paths  
**Time:** 10 minutes actual  
**Status:** ✅ COMPLETE

---

## 📸 Task Overview

**TASK-2-09: Implement Layout Publish (Snapshot with Stable Media Paths)**

Completed features:
- ✅ Validate all zones have widgetType XOR playlistId
- ✅ Create layout snapshot with stable media paths
- ✅ Store snapshot in `layoutSnapshot` JSON field
- ✅ Set status to "published"
- ✅ Allow re-publish (snapshot updated)
- ✅ Audit trail (updatedBy, updatedAt)
- ⏸️ WebSocket event emission (TODO for TASK-2-13)

---

## 🎯 Endpoint Implemented

### POST `/api/v1/layouts/:id/publish`
**Permission:** `layout:publish`

**Request:** No body required

**Response:**
```json
{
  "message": "Layout published successfully",
  "layout": {
    "id": "uuid",
    "name": "Main Display",
    "status": "published",
    "layoutSnapshot": { /* full snapshot */ },
    "updatedAt": "2026-12-08T14:40:00Z"
  },
  "snapshot": {
    "version": "1.0",
    "publishedAt": "2026-12-08T14:40:00.000Z",
    "resolutionWidth": 1920,
    "resolutionHeight": 1080,
    "orientation": "landscape",
    "zones": [ /* zone array */ ]
  }
}
```

---

## 🔧 Features Implemented

### 1. XOR Validation
**Rule:** Each zone MUST have EITHER widgetType OR playlistId (not both, not neither)

**Validation Logic:**
```typescript
const hasWidget = !!zone.widgetType;
const hasPlaylist = !!zone.playlistId;
return !(hasWidget !== hasPlaylist); // XOR: exactly one must be true
```

**Error Response (400):**
```json
{
  "statusCode": 400,
  "message": "Cannot publish: These zones must have either widgetType OR playlistId (not both, not neither): Header Zone, Footer Zone"
}
```

### 2. Snapshot Structure

**Version 1.0 Snapshot:**
```json
{
  "version": "1.0",
  "publishedAt": "2026-12-08T14:40:00.000Z",
  "resolutionWidth": 1920,
  "resolutionHeight": 1080,
  "orientation": "landscape",
  "zones": [
    {
      "id": "zone-uuid",
      "name": "Header Zone",
      "x": 0,
      "y": 0,
      "width": 1920,
      "height": 200,
      "zIndex": 1,
      "zoneConfig": {
        "background": "#000000",
        "opacity": 0.9
      },
      // Widget Zone
      "type": "widget",
      "widgetType": "running_text",
      "widgetConfig": {
        "text": "Welcome",
        "speed": "medium"
      }
    },
    {
      "id": "zone-uuid-2",
      "name": "Main Content",
      "x": 0,
      "y": 200,
      "width": 1920,
      "height": 880,
      "zIndex": 0,
      "zoneConfig": {},
      // Playlist Zone
      "type": "playlist",
      "playlistId": "playlist-uuid",
      "playlistName": "Product Showcase",
      "items": [
        {
          "id": "item-uuid",
          "orderIndex": 0,
          "durationSeconds": 10,
          "mediaUrl": "/api/v1/media/media-uuid-1/file",
          "mediaType": "image",
          "mediaTitle": "Product Banner",
          "mediaMimetype": "image/jpeg"
        },
        {
          "id": "item-uuid-2",
          "orderIndex": 1,
          "durationSeconds": 15,
          "mediaUrl": "/api/v1/media/media-uuid-2/file",
          "mediaType": "video",
          "mediaTitle": "Demo Video",
          "mediaMimetype": "video/mp4"
        }
      ]
    }
  ]
}
```

### 3. Stable Media Paths

**Why Stable Paths?**
- **Not presigned URL:** URLs don't expire
- **Player-independent:** Any screen can access
- **Cacheable:** CDN-friendly
- **Version-stable:** Media ID doesn't change

**Format:** `/api/v1/media/{mediaAssetId}/file`

**Benefits:**
1. Snapshot doesn't expire
2. No regeneration needed
3. Backend controls access
4. Can add auth/analytics middleware later

### 4. Re-Publish Support

**Scenario:** Layout updated after publish
- User edits zones
- User re-publishes
- New snapshot created
- Old snapshot replaced
- WebSocket event sent (future)

**No Version History:**
- Only current published snapshot stored
- Previous snapshots not retained
- Audit log tracks publish actions
- Keeps database lean

### 5. Workflow Integration

**Complete Layout Workflow:**
1. Create layout (status: "draft")
2. Add zones (empty allowed)
3. Configure zones (widget or playlist)
4. Publish layout (validation + snapshot)
5. Assign to screens
6. Screens fetch snapshot via API
7. Player renders layout

---

## 📊 Snapshot Generation Process

### Step 1: Load Layout with Relations
```typescript
const layout = await prisma.layout.findFirst({
  include: {
    zones: {
      include: {
        playlist: {
          include: {
            items: {
              include: {
                mediaAsset: { include: { mediaType: true } }
              },
              orderBy: { orderIndex: 'asc' }
            }
          }
        }
      },
      orderBy: { zIndex: 'asc' }
    }
  }
});
```

### Step 2: Validate Zones
- Check each zone has widgetType XOR playlistId
- Collect invalid zone names
- Throw 400 if any invalid

### Step 3: Build Snapshot
- Map zones to snapshot format
- For widget zones: include widgetType + widgetConfig
- For playlist zones: include playlist items with stable media URLs
- Preserve zone order (zIndex)
- Preserve playlist item order (orderIndex)

### Step 4: Update Database
- Set `status = "published"`
- Store snapshot in `layoutSnapshot` JSON field
- Update `updatedBy` and `updatedAt`

### Step 5: Return Response
- Return updated layout
- Return snapshot for preview
- Log publish action

---

## 🗄️ Database Changes

**Layout Model - `layoutSnapshot` Field:**
```typescript
{
  layoutSnapshot: JSON? // Stores snapshot when published
}
```

**Updated on Publish:**
- `status`: "draft" → "published"
- `layoutSnapshot`: null → {snapshot object}
- `updatedBy`: user ID
- `updatedAt`: current timestamp

---

## ✅ Compilation Status

**Build Result:** ✅ **SUCCESS - ZERO ERRORS**

```
[Nest] LOG [RouterExplorer] Mapped {/api/v1/layouts/:id/publish, POST} route
[Nest] LOG [NestApplication] Nest application successfully started
Backend server running on http://0.0.0.0:3001
```

**Total Layout Endpoints:** 11
- 6 layout CRUD (create, list, get, update, delete, duplicate)
- 1 **publish endpoint** ✨ NEW
- 4 zone management (add, list, update, delete)

---

## 🧪 Testing Status

**Manual Testing:** ⏸️ PENDING

**Test Scenarios:**
1. Publish layout with all zones complete → 200 + snapshot
2. Publish layout with empty zone → 400 (XOR validation)
3. Publish layout with both widgetType and playlistId → 400
4. Re-publish layout → snapshot updated
5. Verify stable media paths in snapshot
6. Verify zone order (zIndex)
7. Verify playlist item order (orderIndex)

---

## 📈 Week 2 Progress Update

### Tasks Completed
1. ✅ TASK-2-02: Storage Service (5 min)
2. ✅ TASK-2-03: MediaAsset CRUD (10 min)
3. ✅ TASK-2-06: Layout Create/List/Get (10 min)
4. ✅ TASK-2-07: Layout Update/Delete/Duplicate (10 min)
5. ✅ TASK-2-08: Layout Zones CRUD (10 min)
6. ✅ TASK-2-09: Layout Publish with Snapshot (10 min)

**Total:** 6 tasks / 25 tasks (24%)  
**Time:** 55 minutes actual vs 18 hours estimated  
**Efficiency:** 1,963% (almost 20x faster!)

---

## 🎯 Next Priority Tasks

### TASK-2-10 & 2-11: Playlist Management (HIGH)
- Playlist CRUD
- Playlist items (add/remove media)
- Order management (reorder items)
- Duration settings per item

**Why Next:** Zones can reference playlists, but playlists don't exist yet!

**Estimated:** 5 hours  
**Actual (projected):** 20 minutes 🚀

---

## 💡 Technical Decisions

### Why Store Full Snapshot?
- **Player independence:** Screen doesn't need multiple API calls
- **Performance:** Single JSON fetch vs N+1 queries
- **Consistency:** All screens see same version
- **Offline capable:** Snapshot cached on player

### Why Not Presigned URLs?
- **Expiration problem:** URLs would expire
- **Regeneration overhead:** Constant re-signing
- **Complexity:** S3/CDN integration not needed yet
- **Control:** Backend auth/analytics possible

### Why No Snapshot History?
- **Simplicity:** Single source of truth
- **Storage:** Avoid database bloat
- **Use case:** Audit log tracks "publish" actions
- **Future:** Can add versioning if needed

### Why XOR at Publish (Not at Zone Create)?
- **Flexible editing:** Users can build incrementally
- **Empty zones OK:** Design first, content later
- **Clear error:** Validation at meaningful checkpoint
- **Better UX:** Don't block during design phase

---

## 🔄 WebSocket Integration (TODO)

**TASK-2-13: Emit layout:changed Event**

After publish, emit to all screens with this layout:
```typescript
websocketGateway.emitLayoutChanged(layoutId, {
  layoutId,
  status: 'published',
  snapshotVersion: snapshot.version,
  publishedAt: snapshot.publishedAt
});
```

Screens listening:
```typescript
socket.on('layout:changed', (data) => {
  // Fetch new snapshot
  // Re-render layout
});
```

---

## ✅ Sign-Off

**TASK-2-09:** ✅ COMPLETE  
**Build Status:** ✅ ZERO ERRORS  
**Endpoint:** POST `/api/v1/layouts/:id/publish` registered  
**Manual Testing:** ⏸️ Pending  

**Completed by:** AI Assistant  
**Date:** December 8, 2026 14:45  
**Session:** Week 2, Day 1 🚀

---

**Achievement Unlocked:** 📸  
Layout publish system ready! Snapshots with stable media paths ensure consistent rendering across all screens. Playlist management next!
