// How data is kept per home.
//
// Saved in Firestore ("cloud"):
//   { accounts: [{ ..., memberships: { homeId: role } }], homes: [], homeData: { homeId: {rooms, devices, ...} }, settings }
//
// Pages only see a "view": the active home's data at the top level, the people
// in that home with their role there, and the homes the signed-in user belongs to.

// Belong to this browser only, never saved
const LOCAL_KEYS = ['selectedRoomId', 'selectedCategory', 'selectedDeviceIds', 'editingRoomId'];
// Not part of any one home
const NON_HOME_KEYS = [...LOCAL_KEYS, 'accounts', 'homes', 'homeData', 'settings', 'activeHomeId', 'activeAccountId', 'isLoggedIn', 'updatedAt'];

const clone = (value) => JSON.parse(JSON.stringify(value)); // also drops `undefined`, which Firestore rejects
const roleLabel = (role) => (role === 'guardian' ? 'Guardian · Admin' : 'Family Member');

export const emptyHome = () => ({
  rooms: [],
  devices: [],
  reminders: [],
  pendingInvites: [],
  permissions: {},
  notifications: [],
  lockdown: { doors: [], actions: [] },
  modeSnapshots: { lockdown: null, night: null },
  lockdownActive: false,
  nightModeActive: false,
  remindersEnabled: true
});

const homePart = (data) => Object.fromEntries(Object.entries(data).filter(([key]) => !NON_HOME_KEYS.includes(key)));

// Turns the old single-home layout into the per-home one. The existing rooms and
// devices go to the first home; guardians keep access to every existing home.
export function toCloud(raw) {
  const data = clone(raw);
  delete data.updatedAt;
  data.accounts.forEach((account) => delete account.password);
  if (data.homeData) return data;

  const firstGuardianId = data.accounts.find((a) => a.role === 'guardian')?.id || data.accounts[0]?.id;
  const homes = (data.homes || []).map((h) => ({ ...h, ownerId: h.ownerId || firstGuardianId }));
  const firstId = homes[0]?.id;
  return {
    homes,
    settings: data.settings,
    homeData: Object.fromEntries(homes.map((h) => [h.id, h.id === firstId ? homePart(data) : emptyHome()])),
    accounts: data.accounts.map(({ role, roleLabel: _, ...profile }) => ({
      ...profile,
      memberships: Object.fromEntries(
        homes.filter((h) => role === 'guardian' || h.id === firstId).map((h) => [h.id, role])
      )
    }))
  };
}

// What the pages see for this user and home
export function toView(cloud, userId, homeId, previous) {
  const me = cloud.accounts.find((a) => a.id === userId);
  const local = Object.fromEntries(LOCAL_KEYS.map((key) => [key, previous?.[key]]));
  local.selectedDeviceIds ||= {};

  return clone({
    ...emptyHome(),
    ...(homeId ? cloud.homeData[homeId] : {}),
    ...local,
    settings: cloud.settings,
    homes: cloud.homes.filter((h) => me?.memberships[h.id]),
    accounts: cloud.accounts
      .filter((a) => a.id === userId || (homeId && a.memberships?.[homeId]))
      .map(({ memberships, lastHomeId, ...profile }) => {
        const role = memberships?.[homeId] || 'guardian';
        return { ...profile, role, roleLabel: roleLabel(role) };
      }),
    activeHomeId: homeId,
    activeAccountId: userId,
    isLoggedIn: Boolean(me)
  });
}

// Writes whatever the pages changed in the view back into the cloud data
export function commitView(cloud, view, userId, homeId) {
  const me = cloud.accounts.find((a) => a.id === userId);
  if (!me) return;

  view.homes.forEach((home) => {
    if (cloud.homes.some((h) => h.id === home.id)) return;
    addHome(cloud, userId, home);
  });
  if (!homeId) return;

  cloud.homeData[homeId] = clone(homePart(view));
  cloud.settings = clone(view.settings);
  view.accounts.forEach(({ role, roleLabel: _, ...profile }) => {
    const account = cloud.accounts.find((a) => a.id === profile.id);
    if (!account) return;
    Object.assign(account, clone(profile));
    if (account.memberships[homeId]) account.memberships[homeId] = role;
  });
}

export function addHome(cloud, userId, home) {
  cloud.homes.push(clone({ ...home, ownerId: home.ownerId || userId }));
  cloud.homeData[home.id] = emptyHome();
  cloud.accounts.find((a) => a.id === userId).memberships[home.id] = 'guardian';
}

// Accepts an invite that matches both the code and the user's email.
// Returns the joined home's id, or null.
export function acceptInvite(cloud, userId, code) {
  const me = cloud.accounts.find((a) => a.id === userId);
  const digits = (text) => String(text || '').replace(/\D/g, '');
  if (!me || !digits(code)) return null;

  for (const [homeId, data] of Object.entries(cloud.homeData)) {
    const invite = (data.pendingInvites || []).find(
      (i) =>
        digits(i.code) === digits(code) &&
        i.email.toLowerCase() === me.email.toLowerCase() &&
        i.expiresAt > Date.now()
    );
    if (!invite) continue;

    me.memberships[homeId] ||= invite.role === 'Guardian' ? 'guardian' : 'member';
    data.pendingInvites = data.pendingInvites.filter((i) => i !== invite);
    return homeId;
  }
  return null;
}

// Removes a member or co-guardian from a home (only allowed by the home's owner).
export function removeMemberFromHome(cloud, actorId, homeId, targetAccountId) {
  const home = cloud.homes.find((h) => h.id === homeId);
  if (!home) return false;

  // Fallback for older homes without ownerId: first guardian in that home
  const ownerId =
    home.ownerId ||
    cloud.accounts.find((a) => a.memberships?.[homeId] === 'guardian')?.id;

  if (actorId !== ownerId || targetAccountId === ownerId) return false;

  const target = cloud.accounts.find((a) => a.id === targetAccountId);
  if (!target || !target.memberships?.[homeId]) return false;

  delete target.memberships[homeId];
  if (target.lastHomeId === homeId) {
    target.lastHomeId = Object.keys(target.memberships)[0] || null;
  }

  const data = cloud.homeData[homeId];
  if (data?.permissions) {
    delete data.permissions[targetAccountId];
  }
  return true;
}