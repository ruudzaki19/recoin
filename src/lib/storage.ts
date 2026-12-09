export interface TrashType {
  id: string;
  name: string;
  icon: string;
  ratePer10GramCoins: number;
  description: string;
}

export const COIN_TO_RUPIAH_RATE = 10; // 1 RECOIN = Rp 10

export const TRASH_TYPES: TrashType[] = [
  {
    id: "can",
    name: "Kaleng Minuman (Aluminium)",
    icon: "🥫",
    ratePer10GramCoins: 15,
    description: "Kaleng soda, teh, larutan, dan kopi aluminium bersih & kering.",
  },
  {
    id: "snack",
    name: "Kemasan Makanan / Plastik",
    icon: "🥨",
    ratePer10GramCoins: 8,
    description: "Bungkus biskuit, sachet camilan, dan kemasan multilayer kering.",
  },
  {
    id: "paper",
    name: "Kertas & Kardus (Paper)",
    icon: "📦",
    ratePer10GramCoins: 10,
    description: "Kardus cokelat, kertas HVS bekas, majalah, dan karton bersih.",
  },
];

export interface VendingTransaction {
  id: string;
  userId?: string;
  userName: string;
  userEmail: string;
  trashType: string;
  weightGram: number;
  earnedCoins: number;
  createdAt: string;
}

export interface RedeemTransaction {
  id: string;
  userId: string;
  userName: string;
  coinsExchanged: number;
  rupiahReceived: number;
  ewalletType: string;
  phone: string;
  createdAt: string;
}

export interface MissionCounts {
  can: number;
  snack: number;
  paper: number;
}

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  password?: string;
  phone: string;
  ewalletType?: string;
  coinBalance: number;
  totalCoinsEarned: number;
  totalRupiahWithdrawn: number;
  totalGrams: number;
  missionCounts?: MissionCounts;
  avatarUrl?: string;
  createdAt: string;
}

const STORAGE_KEY_USERS = "recoin_users_v3";
const STORAGE_KEY_ACTIVE_USER = "recoin_active_user_v3";
const STORAGE_KEY_ACTIVE_RVM_USER = "recoin_active_rvm_user_v3";
const STORAGE_KEY_TRANSACTIONS = "recoin_txs_v3";
const STORAGE_KEY_REDEEMS = "recoin_redeems_v3";

function broadcastUserChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("recoin_user_updated"));
  }
}

function broadcastRvmUserChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("recoin_rvm_user_updated"));
  }
}

export function getStoredUsers(): UserAccount[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(STORAGE_KEY_USERS);
  if (!raw) {
    const defaultUser: UserAccount = {
      id: "REC-USER-01",
      fullName: "Ruud Zaki Bramdani",
      email: "ruud@recoin.id",
      password: "password123",
      phone: "081234567890",
      ewalletType: "",
      coinBalance: 2500,
      totalCoinsEarned: 2500,
      totalRupiahWithdrawn: 0,
      totalGrams: 5000,
      missionCounts: { can: 0, snack: 0, paper: 0 },
      createdAt: "16 September 2026",
    };
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify([defaultUser]));
    return [defaultUser];
  }
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function resolveFreshUser(sessionKey: string): UserAccount | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(sessionKey);
  if (!raw) return null;
  try {
    const sessionUser = JSON.parse(raw) as UserAccount;
    const fresh = getStoredUsers().find((u) => u.id === sessionUser.id);
    return fresh || sessionUser;
  } catch {
    return null;
  }
}

export function getActiveUser(): UserAccount | null {
  return resolveFreshUser(STORAGE_KEY_ACTIVE_USER);
}

export function getActiveRvmUser(): UserAccount | null {
  return resolveFreshUser(STORAGE_KEY_ACTIVE_RVM_USER);
}

export function setActiveUser(user: UserAccount | null) {
  if (typeof window === "undefined") return;
  if (!user) {
    localStorage.removeItem(STORAGE_KEY_ACTIVE_USER);
  } else {
    localStorage.setItem(STORAGE_KEY_ACTIVE_USER, JSON.stringify(user));
  }
  broadcastUserChange();
}

export function setActiveRvmUser(user: UserAccount | null) {
  if (typeof window === "undefined") return;
  if (!user) {
    localStorage.removeItem(STORAGE_KEY_ACTIVE_RVM_USER);
  } else {
    localStorage.setItem(STORAGE_KEY_ACTIVE_RVM_USER, JSON.stringify(user));
  }
  broadcastRvmUserChange();
}

function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-()]/g, "").trim();
}

function findMatchedUser(identifier: string, pass: string): UserAccount | undefined {
  const users = getStoredUsers();
  const cleanId = identifier.trim().toLowerCase();
  const cleanPhone = normalizePhone(identifier);
  return users.find((u) => {
    const emailMatch = u.email.toLowerCase() === cleanId;
    const phoneMatch = cleanPhone.length > 0 && normalizePhone(u.phone) === cleanPhone;
    return (emailMatch || phoneMatch) && u.password === pass;
  });
}

export function registerUser(newUser: UserAccount): { success: boolean; message: string } {
  const users = getStoredUsers();
  if (users.some((u) => u.email.toLowerCase() === newUser.email.trim().toLowerCase())) {
    return { success: false, message: "Email sudah terdaftar. Gunakan email lain." };
  }
  const cleanPhone = normalizePhone(newUser.phone);
  if (cleanPhone && users.some((u) => normalizePhone(u.phone) === cleanPhone)) {
    return { success: false, message: "Nomor HP sudah terdaftar. Gunakan nomor lain." };
  }
  const userToSave: UserAccount = {
    ...newUser,
    email: newUser.email.trim(),
    phone: newUser.phone.trim(),
    missionCounts: newUser.missionCounts || { can: 0, snack: 0, paper: 0 },
  };
  users.push(userToSave);
  localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
  setActiveUser(userToSave);
  return { success: true, message: "Pendaftaran berhasil!" };
}

export function loginUser(identifier: string, pass: string): { success: boolean; message: string } {
  const matched = findMatchedUser(identifier, pass);
  if (!matched) {
    return { success: false, message: "Email/No. HP atau kata sandi tidak cocok." };
  }
  setActiveUser(matched);
  return { success: true, message: "Login berhasil!" };
}

export function loginRvmUser(identifier: string, pass: string): { success: boolean; message: string } {
  const matched = findMatchedUser(identifier, pass);
  if (!matched) {
    return { success: false, message: "Email/No. HP atau kata sandi tidak cocok." };
  }
  setActiveRvmUser(matched);
  return { success: true, message: "Login RVM berhasil!" };
}

export function logoutUser() {
  if (typeof window !== "undefined") {
    localStorage.removeItem(STORAGE_KEY_ACTIVE_USER);
  }
  broadcastUserChange();
}

export function logoutRvmUser() {
  if (typeof window !== "undefined") {
    localStorage.removeItem(STORAGE_KEY_ACTIVE_RVM_USER);
  }
  broadcastRvmUserChange();
}

function updateUserById(userId: string, data: Partial<UserAccount>): UserAccount | null {
  const users = getStoredUsers();
  const idx = users.findIndex((u) => u.id === userId);
  const baseUser =
    idx !== -1
      ? users[idx]
      : getActiveUser()?.id === userId
      ? getActiveUser()
      : getActiveRvmUser()?.id === userId
      ? getActiveRvmUser()
      : null;

  if (!baseUser) return null;

  const updated: UserAccount = { ...baseUser, ...data };

  if (idx !== -1) {
    users[idx] = updated;
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
  }

  if (getActiveUser()?.id === userId) {
    localStorage.setItem(STORAGE_KEY_ACTIVE_USER, JSON.stringify(updated));
    broadcastUserChange();
  }

  if (getActiveRvmUser()?.id === userId) {
    localStorage.setItem(STORAGE_KEY_ACTIVE_RVM_USER, JSON.stringify(updated));
    broadcastRvmUserChange();
  }

  return updated;
}

export function updateUserProfile(data: Partial<UserAccount>): UserAccount | null {
  const current = getActiveUser();
  if (!current) return null;
  return updateUserById(current.id, data);
}

export function updateRvmUserProfile(data: Partial<UserAccount>): UserAccount | null {
  const current = getActiveRvmUser();
  if (!current) return null;
  return updateUserById(current.id, data);
}

export function getStoredTransactions(): VendingTransaction[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(STORAGE_KEY_TRANSACTIONS);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveVendingTransaction(tx: VendingTransaction, targetUserId?: string) {
  const all = getStoredTransactions();
  all.unshift(tx);
  localStorage.setItem(STORAGE_KEY_TRANSACTIONS, JSON.stringify(all));

  const uid = targetUserId || tx.userId || getActiveUser()?.id;
  if (uid) {
    const target = getStoredUsers().find((u) => u.id === uid) || getActiveRvmUser() || getActiveUser();
    if (target && target.id === uid) {
      updateUserById(uid, {
        coinBalance: (target.coinBalance || 0) + tx.earnedCoins,
        totalCoinsEarned: (target.totalCoinsEarned || 0) + tx.earnedCoins,
        totalGrams: (target.totalGrams || 0) + tx.weightGram,
      });
    }
  }
  broadcastUserChange();
}

export function getStoredRedeems(): RedeemTransaction[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(STORAGE_KEY_REDEEMS);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function redeemCoinsToEwallet(
  coinsToRedeem: number,
  ewallet: string,
  phoneNumber: string
): { success: boolean; message: string; data?: RedeemTransaction } {
  const current = getActiveUser();
  if (!current) {
    return { success: false, message: "Harap login terlebih dahulu untuk menukarkan koin." };
  }

  if (coinsToRedeem <= 0 || (current.coinBalance || 0) < coinsToRedeem) {
    return { success: false, message: "Saldo RECOIN Anda tidak mencukupi untuk penukaran ini." };
  }

  const rupiahObtained = coinsToRedeem * COIN_TO_RUPIAH_RATE;

  updateUserProfile({
    coinBalance: current.coinBalance - coinsToRedeem,
    totalRupiahWithdrawn: (current.totalRupiahWithdrawn || 0) + rupiahObtained,
  });

  const now = new Date();
  const formattedDate = now.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const formattedTime =
    now.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }) + " WIB";

  const redeemTx: RedeemTransaction = {
    id: "WD-" + Date.now().toString(36).toUpperCase(),
    userId: current.id,
    userName: current.fullName,
    coinsExchanged: coinsToRedeem,
    rupiahReceived: rupiahObtained,
    ewalletType: ewallet,
    phone: phoneNumber,
    createdAt: `${formattedDate} • ${formattedTime}`,
  };

  const redeems = getStoredRedeems();
  redeems.unshift(redeemTx);
  localStorage.setItem(STORAGE_KEY_REDEEMS, JSON.stringify(redeems));

  return {
    success: true,
    message: `Penarikan berhasil! Rp${rupiahObtained.toLocaleString("id-ID")} telah dikirim ke ${ewallet}.`,
    data: redeemTx,
  };
}