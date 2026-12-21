// New Screen + Layout Types
export interface MediaFile {
  id: number;
  name: string;
  url: string;
  type: string;
  duration?: number;
}

export interface Playlist {
  id: number;
  name: string;
  items: {
    id: number;
    order: number;
    duration: number;
    media: MediaFile;
  }[];
}

export interface LayoutZone {
  id: number;
  name: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  width: number; // percentage 0-100
  height: number; // percentage 0-100
  zIndex: number;
  shape: 'rect' | 'rounded' | 'circle';
  borderRadius: number;
  widgetType: 'queue' | 'running_text' | 'schedule' | 'datetime' | null;
  widgetConfig: any;
  playlistId: number | null;
  playlist?: Playlist;
}

export interface Layout {
  id: number;
  name: string;
  status: 'draft' | 'published';
  zones: LayoutZone[];
}

export interface Screen {
  id: number;
  signageCode: string;
  name: string;
  location: string;
  description: string | null;
  isOnline: boolean;
  activeLayoutId: number | null;
  activeLayout?: Layout;
}

// Queue data
export interface QueueSlot {
  id: number;
  clientId: string;
  slotNumber: number;
  loketName: string;
  currentNumber: string;
  updatedAt: string;
}

export interface QueueCallEvent {
  slotNumber: number;
  loketName: string;
  currentNumber: string;
}

// Legacy types (kept for backward compatibility)
export interface ScheduleRow {
  poli: string;
  dokter: string;
  jam: string;
}

export interface LayoutConfig {
  BackGround?: { x: number; y: number; w: number; h: number };
  Antrian1?: { x: number; y: number; w: number; h: number };
  Antrian2?: { x: number; y: number; w: number; h: number };
  Antrian3?: { x: number; y: number; w: number; h: number };
  Antrian4?: { x: number; y: number; w: number; h: number };
  Antrian5?: { x: number; y: number; w: number; h: number };
  Video?: { x: number; y: number; w: number; h: number };
  Slide?: { x: number; y: number; w: number; h: number };
  Tabel?: { x: number; y: number; w: number; h: number };
  RText?: { x: number; y: number; w: number; h: number };
  DateTime?: { x: number; y: number; w: number; h: number };
}

export interface SignageConfig {
  client: {
    id: string;
    description: string;
  };
  content: {
    videoUrls: string[];
    slideUrls: string[];
    runningText: string;
    scheduleTable: ScheduleRow[];
    backgroundUrl: string;
    layoutConfig?: LayoutConfig;
    videoMode?: 'video' | 'slideshow';
    slideDuration?: number;
  };
  queueSlots: QueueSlot[];
}
