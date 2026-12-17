import {
  saveCloudState,
  subscribeCloudState,
  signUpWithEmail,
  signInWithEmail,
  signOutUser,
  watchAuth
} from './firebase.js';
import { toCloud, toView, commitView, addHome, acceptInvite, removeMemberFromHome } from './households.js';

const SAVE_DELAY_MS = 400; // groups rapid changes into one write

// Same text for same data, whatever order Firestore returns the keys in
function fingerprint(value) {
  return JSON.stringify(value, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
      : v
  );
}

const DEFAULT_STATE = {
  activeHomeId: 'home-utama',
  activeAccountId: 'acc-guardian',
  isLoggedIn: false,
  selectedRoomId: 'living-room',
  selectedCategory: 'Lighting',
  selectedDeviceIds: {}, // Key: `${roomId}::${category}` -> deviceId

  remindersEnabled: true,
  lockdownActive: false,
  nightModeActive: false,
  modeSnapshots: {
    lockdown: null,
    night: null
  },

  homes: [
    { id: 'home-utama', name: 'Rumah Utama', address: 'Jakarta Selatan' },
    { id: 'home-villa', name: 'Villa Puncak', address: 'Bogor' }
  ],

  accounts: [
    {
      id: 'acc-guardian',
      name: 'Budi (Dad)',
      email: 'budi.santoso@gmail.com',
      role: 'guardian',
      roleLabel: 'Guardian · Admin',
      initials: 'BD'
    },
    {
      id: 'acc-oma',
      name: 'Grandma (Oma)',
      email: 'oma.family@gmail.com',
      role: 'member',
      roleLabel: 'Family Member',
      initials: 'OM'
    },
    {
      id: 'acc-jayson',
      name: 'Jayson',
      email: 'jayson@gmail.com',
      role: 'member',
      roleLabel: 'Family Member',
      initials: 'JC'
    }
  ],

  reminders: [
    { id: 'rem-1', title: 'Refrigerator Door Open', desc: 'Door has been left open for 2 minutes.', severity: 'Alert', done: false },
    { id: 'rem-2', title: 'Oven Preheated', desc: 'Your oven has reached 180°c.', severity: 'Alert', done: false },
    { id: 'rem-3', title: 'Back Patio Door Unlocked', desc: 'Unsecured for more than 15 minutes.', severity: 'Alert', done: false },
    { id: 'rem-4', title: 'Humidifier Water Low', desc: 'Living Room humidifier tank is below 15%.', severity: 'Alert', done: false }
  ],

  pendingInvites: [
    { id: 'inv-1', name: 'Lola (Sister)', email: 'lola@gmail.com', role: 'Family Member', status: 'Pending' },
    { id: 'inv-2', name: 'Lalo', email: 'lalo@gmail.com', role: 'Guardian', status: 'Pending' }
  ],

  rooms: [
    { id: 'living-room', name: 'Living Room', floor: '1st Floor', icon: 'sofa', photo: '', hasCctv: true, active: true },
    { id: 'dining-room', name: 'Dining Room', floor: '1st Floor', icon: 'dining', photo: '', hasCctv: true, active: true },
    { id: 'bedroom-main', name: 'Bed Room', floor: '2nd Floor', icon: 'bed', photo: '', hasCctv: false, active: true },
    { id: 'bedroom-oma', name: 'Bedroom Oma', floor: '1st Floor', icon: 'bed', photo: '', hasCctv: false, active: false },
    { id: 'kitchen', name: 'Kitchen', floor: '1st Floor', icon: 'kitchen', photo: '', hasCctv: true, active: true },
    { id: 'garage', name: 'Garage', floor: '1st Floor', icon: 'garage', photo: '', hasCctv: true, active: true },
    { id: 'parents-bedroom', name: "Parent's Bedroom", floor: '2nd Floor', icon: 'bed', photo: '', hasCctv: false, active: false },
    { id: 'study-room', name: 'Study Room', floor: '2nd Floor', icon: 'lamp', photo: '', hasCctv: false, active: true },
    { id: 'balcony', name: 'Balcony', floor: '2nd Floor', icon: 'sofa', photo: '', hasCctv: true, active: true }
  ],

  devices: [
    // Living Room — Lighting (5 lamps so right panel overflows & scrolls)
    { id: 'dev-l1', roomId: 'living-room', name: 'Table Lamp', brand: 'Philips', category: 'Lighting', variant: 'table-lamp', isOn: true, watts: 12, intensity: 40, unit: '%' },
    { id: 'dev-l2', roomId: 'living-room', name: 'Pendant Light', brand: 'LightyLight', category: 'Lighting', variant: 'pendant-lamp', isOn: true, watts: 24, intensity: 80, unit: '%' },
    { id: 'dev-l3', roomId: 'living-room', name: 'Floor Lamp', brand: 'IKEA', category: 'Lighting', variant: 'floor-lamp', isOn: true, watts: 18, intensity: 30, unit: '%' },
    { id: 'dev-l4', roomId: 'living-room', name: 'Reading Desk Lamp', brand: 'Philips', category: 'Lighting', variant: 'desk-lamp', isOn: false, watts: 10, intensity: 65, unit: '%' },
    { id: 'dev-l5', roomId: 'living-room', name: 'Accent Wall Lamp', brand: 'Hue', category: 'Lighting', variant: 'table-lamp', isOn: true, watts: 9, intensity: 55, unit: '%' },

    // Living Room — Other categories
    { id: 'dev-1', roomId: 'living-room', name: 'Main Humidifier', brand: 'Deermis', category: 'Humidifier', variant: 'humidifier', isOn: true, watts: 35, intensity: 60, unit: '%', targetHumidity: 55, tankWater: 80, mode: 'Auto', uvSanitize: true, nightLight: false },
    { id: 'dev-1b', roomId: 'living-room', name: 'Corner Mist Diffuser', brand: 'Deermis', category: 'Humidifier', variant: 'humidifier', isOn: false, watts: 18, intensity: 45, unit: '%', targetHumidity: 50, tankWater: 92, mode: 'Sleep', uvSanitize: false, nightLight: true },
    { id: 'dev-2', roomId: 'living-room', name: 'Living Room Speaker', brand: 'Beat', category: 'Speaker', variant: 'speaker', isOn: true, watts: 18, intensity: 45, unit: '%', track: 'Morning Chill', artist: 'Lo-Fi Radio', playing: true, preset: 'Balanced', multiroom: false },
    { id: 'dev-2b', roomId: 'living-room', name: 'TV Soundbar', brand: 'Beat', category: 'Speaker', variant: 'speaker', isOn: true, watts: 32, intensity: 65, unit: '%', track: 'Movie Mode Boost', artist: 'TV Surround', playing: false, preset: 'Bass Boost', multiroom: true },
    { id: 'dev-3', roomId: 'living-room', name: 'Robot Vacuum', brand: 'Blaupunkt', category: 'Robot Vacuum', variant: 'vacuum', isOn: true, watts: 45, intensity: 85, unit: '%', status: 'Docked', battery: 88, mode: 'Auto', suction: 'Normal', schedule: 'Daily · 10:00 AM', scheduleOn: true, dustbin: 32, filter: 85 },
    { id: 'dev-4', roomId: 'living-room', name: 'Pet Feeder', brand: 'Panda', category: 'Pet Feeder', variant: 'feeder', isOn: true, watts: 12, intensity: 100, unit: '%', status: 'Ready', foodLevel: 75, portion: 2, schedule: '7:00 AM · 6:00 PM', lastFed: '7:01 AM' },
    { id: 'dev-7', roomId: 'living-room', name: 'Air Conditioner', brand: 'Daikin', category: 'Air Conditioner', variant: 'ac', isOn: true, watts: 140, intensity: 70, unit: '%', temp: 22, mode: 'Cool', fanSpeed: 'Med', swing: true, timer: false },

    // Dining Room
    { id: 'dev-13', roomId: 'dining-room', name: 'Dining Chandelier', brand: 'LightyLight', category: 'Lighting', variant: 'pendant-lamp', isOn: true, watts: 35, intensity: 75, unit: '%' },
    { id: 'dev-13b', roomId: 'dining-room', name: 'Sideboard Lamp', brand: 'Philips', category: 'Lighting', variant: 'table-lamp', isOn: false, watts: 12, intensity: 40, unit: '%' },
    { id: 'dev-14', roomId: 'dining-room', name: 'Dining AC', brand: 'Samsung', category: 'Air Conditioner', variant: 'ac', isOn: true, watts: 50, intensity: 65, unit: '%', temp: 23, mode: 'Cool', fanSpeed: 'Low', swing: false, timer: false },
    { id: 'dev-14b', roomId: 'dining-room', name: 'Dining Speaker', brand: 'Beat', category: 'Speaker', variant: 'speaker', isOn: false, watts: 15, intensity: 35, unit: '%', track: 'Jazz Lunch', artist: 'Classic Jazz', playing: false, preset: 'Vocal', multiroom: false },

    // Bed Room
    { id: 'dev-15', roomId: 'bedroom-main', name: 'Ceiling Light', brand: 'LightyLight', category: 'Lighting', variant: 'pendant-lamp', isOn: true, watts: 22, intensity: 60, unit: '%' },
    { id: 'dev-15b', roomId: 'bedroom-main', name: 'Bedside Lamp', brand: 'Philips', category: 'Lighting', variant: 'table-lamp', isOn: true, watts: 10, intensity: 35, unit: '%' },
    { id: 'dev-16', roomId: 'bedroom-main', name: 'Bedroom AC', brand: 'Samsung', category: 'Air Conditioner', variant: 'ac', isOn: true, watts: 68, intensity: 75, unit: '%', temp: 21, mode: 'Sleep', fanSpeed: 'Auto', swing: true, timer: true },
    { id: 'dev-16b', roomId: 'bedroom-main', name: 'Bedroom Humidifier', brand: 'Deermis', category: 'Humidifier', variant: 'humidifier', isOn: true, watts: 25, intensity: 50, unit: '%', targetHumidity: 50, tankWater: 65, mode: 'Sleep', uvSanitize: true, nightLight: true },

    // Bedroom Oma
    { id: 'dev-17', roomId: 'bedroom-oma', name: 'Oma Bedside Lamp', brand: 'Philips', category: 'Lighting', variant: 'table-lamp', isOn: false, watts: 10, intensity: 40, unit: '%' },
    { id: 'dev-18', roomId: 'bedroom-oma', name: 'Oma AC', brand: 'Daikin', category: 'Air Conditioner', variant: 'ac', isOn: false, watts: 0, intensity: 50, unit: '%', temp: 24, mode: 'Cool', fanSpeed: 'Low', swing: false, timer: false },
    { id: 'dev-19', roomId: 'bedroom-oma', name: 'Radio Speaker', brand: 'B&O', category: 'Speaker', variant: 'speaker', isOn: false, watts: 0, intensity: 30, unit: '%', track: 'Classic Radio', artist: 'RRI Jakarta', playing: false, preset: 'Vocal', multiroom: false },

    // Kitchen
    { id: 'dev-9', roomId: 'kitchen', name: 'Kitchen Counter Lights', brand: 'Philips', category: 'Lighting', variant: 'pendant-lamp', isOn: true, watts: 20, intensity: 90, unit: '%' },
    { id: 'dev-10', roomId: 'kitchen', name: 'Smart Refrigerator', brand: 'LG', category: 'Appliances', variant: 'humidifier', isOn: true, watts: 95, intensity: 80, unit: '%', temp: 3, freezerTemp: -18, expressFreeze: false, iceMaker: true, doorAlarm: true },
    { id: 'dev-11', roomId: 'kitchen', name: 'Smart Oven', brand: 'Bosch', category: 'Appliances', variant: 'feeder', isOn: false, watts: 0, intensity: 0, unit: '%', temp: 180, timer: 35, mode: 'Bake', interiorLight: true },

    // Garage
    { id: 'dev-22', roomId: 'garage', name: 'Garage Overhead Light', brand: 'Philips', category: 'Lighting', variant: 'pendant-lamp', isOn: true, watts: 28, intensity: 100, unit: '%' },
    { id: 'dev-23', roomId: 'garage', name: 'EV Wall Charger', brand: 'Tesla', category: 'Power', variant: 'feeder', isOn: true, watts: 180, intensity: 85, unit: '%', status: 'Charging', chargeRate: '11kW', progress: 78 },

    // Parent's Bedroom
    { id: 'dev-20', roomId: 'parents-bedroom', name: 'Master Pendant', brand: 'Philips', category: 'Lighting', variant: 'pendant-lamp', isOn: false, watts: 18, intensity: 50, unit: '%' },
    { id: 'dev-21', roomId: 'parents-bedroom', name: 'Master AC', brand: 'Daikin', category: 'Air Conditioner', variant: 'ac', isOn: false, watts: 85, intensity: 60, unit: '%', temp: 22, mode: 'Cool', fanSpeed: 'Med', swing: true, timer: false },

    // Study Room
    { id: 'dev-24', roomId: 'study-room', name: 'Architect Desk Lamp', brand: 'Philips', category: 'Lighting', variant: 'desk-lamp', isOn: true, watts: 14, intensity: 85, unit: '%' },
    { id: 'dev-25', roomId: 'study-room', name: 'Study Speaker', brand: 'Beat', category: 'Speaker', variant: 'speaker', isOn: true, watts: 16, intensity: 45, unit: '%', track: 'Deep Focus Lo-Fi', artist: 'Study Beats', playing: true, preset: 'Balanced', multiroom: false },

    // Balcony
    { id: 'dev-26', roomId: 'balcony', name: 'Balcony String Lights', brand: 'Hue', category: 'Lighting', variant: 'floor-lamp', isOn: true, watts: 15, intensity: 65, unit: '%' }
  ],

  permissions: {
    'acc-oma': ['dev-1', 'dev-l1', 'dev-l2', 'dev-7', 'dev-9', 'dev-10', 'dev-17', 'dev-18', 'dev-19'],
    'acc-jayson': ['dev-1', 'dev-2', 'dev-l1', 'dev-l2', 'dev-7', 'dev-15', 'dev-16', 'dev-22']
  },

  lockdown: {
    doors: [
      { id: 'door-1', name: 'Front Door', location: 'Main Entrance · Exterior', enabled: true },
      { id: 'door-2', name: 'Back Door', location: 'Kitchen Patio · Exterior', enabled: true },
      { id: 'door-3', name: 'Garage Door', location: 'Garage · Exterior', enabled: true },
      { id: 'door-4', name: "Parent's Bedroom Lock", location: '2nd Floor · Interior', enabled: false },
      { id: 'door-5', name: 'Side Gate Lock', location: 'Garden · Exterior', enabled: true },
      { id: 'door-6', name: 'Guest Room Lock', location: '1st Floor · Interior', enabled: false },
      { id: 'door-7', name: 'Balcony Sliding Door', location: '2nd Floor · Exterior', enabled: true },
      { id: 'door-8', name: 'Storage Room Lock', location: '1st Floor · Interior', enabled: true }
    ],
    actions: [
      { id: 'act-1', name: 'Front Porch CCTV', desc: 'Enable continuous recording & motion alerts', enabled: true },
      { id: 'act-2', name: 'Backyard CCTV', desc: 'Enable continuous recording & motion alerts', enabled: true },
      { id: 'act-3', name: 'Garage CCTV', desc: 'Enable continuous recording & motion alerts', enabled: true },
      { id: 'act-4', name: 'Exterior & Porch Lights', desc: 'Turn on automatically for visibility', enabled: true },
      { id: 'act-5', name: 'Driveway Floodlight', desc: 'Turn on automatically for visibility', enabled: true },
      { id: 'act-6', name: 'Door Tamper Alerts', desc: 'Instant push alert on forced entry', enabled: true },
      { id: 'act-7', name: 'Window Glass-Break Sensor', desc: 'Sound indoor chime & notify Guardians', enabled: true },
      { id: 'act-8', name: 'Side Alley Motion Light', desc: 'Activate spotlight on movement', enabled: false }
    ]
  },

  notifications: [
    { id: 'n-1', title: 'Lockdown Ready', body: 'All 6 exterior locks are online and responsive.', time: '5m ago', unread: true },
    { id: 'n-2', title: 'Energy Efficiency Up', body: 'Power usage is 12% lower than last week.', time: '1h ago', unread: true },
    { id: 'n-3', title: 'Invite Pending', body: 'Lola (Sister) has not accepted her invite yet.', time: '3h ago', unread: false }
  ],

  settings: {
    language: 'English (US)',
    appearance: 'light',
    tempUnit: 'C',
    offlineAlerts: true,
    highEnergyAlerts: true,
    weeklyReport: false,
    autoFirmware: true,
    twoFactor: true
  }
};

class Store {
  constructor() {
    this.listeners = new Set();
    this.cloud = toCloud(DEFAULT_STATE); // everything saved, for all homes
    this.userId = null;
    this.homeId = null;
    this.state = toView(this.cloud, null, null); // what the pages see

    this.cloudReady = false; // wait for server snapshot before writing
    this.cloudFingerprint = '';
    this.saveTimer = null;
    this.signedInUser = null; // waiting to be matched with a profile
    this.pendingName = '';
    this.sessionReady = false; // false until we know whether someone is signed in
    watchAuth((user) => this.handleAuth(user));
    subscribeCloudState((remote) => this.applyCloudState(remote));
    window.addEventListener('pagehide', () => this.flushCloudSave());
  }

  applyCloudState(remote) {
    this.cloudReady = true;
    if (!remote) {
      this.scheduleCloudSave(); // empty database: seed with DEFAULT_STATE
      this.syncSession();
      return;
    }
    if (this.saveTimer) return; // a newer local change is queued to write

    this.cloud = toCloud(remote);
    const { updatedAt, ...saved } = remote;
    this.cloudFingerprint = fingerprint(saved);

    const before = fingerprint(this.state);
    const me = this.me();
    if (me && !me.memberships[this.homeId]) this.homeId = this.defaultHome(me);
    this.state = toView(this.cloud, this.userId, this.homeId, this.state);
    if (fingerprint(this.state) !== before) this.emit();

    this.scheduleCloudSave(); // writes back only if the layout was upgraded
    this.syncSession();
  }

  me() {
    return this.cloud.accounts.find((a) => a.id === this.userId);
  }

  defaultHome(account) {
    if (account.memberships[account.lastHomeId]) return account.lastHomeId;
    return Object.keys(account.memberships)[0] || null;
  }

  handleAuth(user) {
    this.signedInUser = user;
    if (user) {
      this.syncSession();
      return;
    }
    this.sessionReady = true;
    this.userId = null;
    this.homeId = null;
    this.state = toView(this.cloud, null, null);
    this.emit();
  }

  // Match the signed-in email with a profile, creating one (with no home) for a
  // new user. Needs the cloud copy, so it may run later.
  syncSession() {
    const user = this.signedInUser;
    if (!user || !this.cloudReady) return;
    this.signedInUser = null;

    const email = user.email.toLowerCase();
    let account = this.cloud.accounts.find((a) => a.email.toLowerCase() === email);
    if (!account) {
      const name = this.pendingName || email.split('@')[0];
      account = {
        id: `acc-${user.uid}`,
        name,
        email: user.email,
        initials: name.split(/\s+/).slice(0, 2).map((p) => p[0].toUpperCase()).join(''),
        memberships: {}
      };
      this.cloud.accounts.push(account);
    }
    this.pendingName = '';
    this.userId = account.id;
    this.sessionReady = true;
    this.openHome(this.defaultHome(account));
  }

  openHome(homeId) {
    this.homeId = homeId;
    if (homeId) this.me().lastHomeId = homeId;
    const fresh = { selectedCategory: this.state.selectedCategory, selectedRoomId: this.cloud.homeData[homeId]?.rooms[0]?.id };
    this.state = toView(this.cloud, this.userId, homeId, fresh);
    this.scheduleCloudSave();
    this.emit();
  }

  createHome(name, address) {
    commitView(this.cloud, this.state, this.userId, this.homeId);
    const home = { id: `home-${Date.now()}`, name, address };
    addHome(this.cloud, this.userId, home);
    this.openHome(home.id);
  }

  // Returns the joined home, or null if no invite matches
  joinHome(code) {
    commitView(this.cloud, this.state, this.userId, this.homeId);
    const homeId = acceptInvite(this.cloud, this.userId, code);
    if (!homeId) return null;
    this.openHome(homeId);
    return this.cloud.homes.find((h) => h.id === homeId);
  }

  login(email, password) {
    return signInWithEmail(email, password);
  }

  register(name, email, password) {
    this.pendingName = name;
    return signUpWithEmail(email, password);
  }

  scheduleCloudSave() {
    if (!this.cloudReady) return;
    if (!this.saveTimer && fingerprint(this.cloud) === this.cloudFingerprint) return;
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.flushCloudSave(), SAVE_DELAY_MS);
  }

  flushCloudSave() {
    if (!this.saveTimer || !this.cloudReady) return;
    clearTimeout(this.saveTimer);
    this.saveTimer = null;
    this.cloudFingerprint = fingerprint(this.cloud);
    saveCloudState(this.cloud);
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    commitView(this.cloud, this.state, this.userId, this.homeId);
    const next = this.state.activeHomeId;
    if (next !== this.homeId && this.me()?.memberships[next]) {
      this.openHome(next); // the page switched homes
      return;
    }
    this.scheduleCloudSave();
    this.emit();
  }

  emit() {
    this.listeners.forEach((fn) => fn(this.state));
  }

  getState() {
    return this.state;
  }

  getActiveAccount() {
    return (
      this.state.accounts.find((a) => a.id === this.state.activeAccountId) ||
      { id: null, name: '', email: '', initials: '?', role: 'guardian', roleLabel: '' } // signed out
    );
  }

  logout() {
    return signOutUser();
  }

  markNotificationsRead() {
    this.state.notifications.forEach((n) => (n.unread = false));
    this.notify();
  }

  toggleLockdownMode() {
    if (!this.state.lockdownActive) {
      this.state.modeSnapshots.lockdown = this.state.devices.map((d) => ({
        id: d.id,
        isOn: d.isOn,
        intensity: d.intensity
      }));
      this.state.lockdownActive = true;
      this.state.devices.forEach((d) => {
        if (d.category === 'Lighting' && (d.roomId === 'garage' || d.roomId === 'balcony')) {
          d.isOn = true;
          d.intensity = 100;
        } else if (d.category === 'Speaker' || d.category === 'Robot Vacuum') {
          d.isOn = false;
        }
      });
    } else {
      this.state.lockdownActive = false;
      const snap = this.state.modeSnapshots.lockdown;
      if (snap) {
        snap.forEach((saved) => {
          const dev = this.state.devices.find((d) => d.id === saved.id);
          if (dev) {
            dev.isOn = saved.isOn;
            dev.intensity = saved.intensity;
          }
        });
        this.state.modeSnapshots.lockdown = null;
      }
    }
    this.notify();
    return this.state.lockdownActive;
  }

  toggleNightMode() {
    if (!this.state.nightModeActive) {
      this.state.modeSnapshots.night = this.state.devices.map((d) => ({
        id: d.id,
        isOn: d.isOn,
        intensity: d.intensity
      }));
      this.state.nightModeActive = true;
      this.state.devices.forEach((d) => {
        if (d.category === 'Lighting') {
          d.isOn = true;
          d.intensity = Math.max(d.intensity, 45);
        }
      });
    } else {
      this.state.nightModeActive = false;
      const snap = this.state.modeSnapshots.night;
      if (snap) {
        snap.forEach((saved) => {
          const dev = this.state.devices.find((d) => d.id === saved.id);
          if (dev) {
            dev.isOn = saved.isOn;
            dev.intensity = saved.intensity;
          }
        });
        this.state.modeSnapshots.night = null;
      }
    }
    this.notify();
    return this.state.nightModeActive;
  }

  isCurrentHomeOwner() {
    const home = this.state.homes.find((h) => h.id === this.state.activeHomeId);
    if (!home) return false;
    const ownerId =
      home.ownerId ||
      this.state.accounts.find((a) => a.role === 'guardian')?.id;
    return this.state.activeAccountId === ownerId;
  }

  removeMember(targetAccountId) {
    const ok = removeMemberFromHome(
      this.cloud,
      this.state.activeAccountId,
      this.state.activeHomeId,
      targetAccountId
    );
    if (!ok) return false;
    this.state = toView(this.cloud, this.state.activeAccountId, this.state.activeHomeId, this.state);
    this.notify();
    return true;
  }

  update(mutator) {
    mutator(this.state);
    this.notify();
  }

  resetDemoData() {
    this.cloud = toCloud(DEFAULT_STATE);
    this.openHome(this.me() ? this.defaultHome(this.me()) : null);
  }
}

export const store = new Store();