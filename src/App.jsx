import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Bell,
  Settings,
  Home,
  User,
  MessageSquare,
  Users,
  Shirt,
  Backpack,
  ArrowLeftRight,
  Building2,
  Newspaper,
  Store,
  Gift,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  X,
  CheckCircle2,
  Loader2,
  UserPlus,
  Upload,
  Tag,
  Gamepad2,
  Paintbrush,
  PiggyBank,
  Info,
  SquarePen,
  Menu,
  History,
  Trash2,
  BadgeCheck,
} from 'lucide-react';

// ============================================================================
// 1. INITIAL DATA & CONSTANTS
// ============================================================================

const STORAGE_KEYS = {
  BALANCE: 'rblx_dark_balance_goata_v5',
  FRIENDS: 'rblx_dark_friends_goata_v5',
  HISTORY: 'rblx_dark_history_goata_v5',
  PROFILE: 'rblx_dark_profile_goata_v5',
};

const DEFAULT_PROFILE = {
  displayName: 'Goata',
  username: 'danielparent004',
  avatarUrl: undefined,
};

const DEFAULT_FRIENDS = [
  { id: 'f_1', username: 'whamzgod', displayName: 'whamzgod', hasPlus: true, avatarStyle: 'dark' },
  { id: 'f_2', username: 'EGGICKAL', displayName: 'EGGICKAL', hasPlus: true, avatarStyle: 'red' },
  { id: 'f_3', username: 'MJ_istheking', displayName: 'MJ_istheking', hasPlus: false, avatarStyle: 'blue' },
  { id: 'f_4', username: 'Jayplayz', displayName: 'Jayplayz', hasPlus: false, avatarStyle: 'tan' },
  { id: 'f_5', username: 'KiraVortex', displayName: 'KiraVortex', hasPlus: true, avatarStyle: 'purple' },
  { id: 'f_6', username: 'BloxMaverick', displayName: 'BloxMaverick', hasPlus: false, avatarStyle: 'green' },
];

const BONUS_PACKAGES = [
  { robux: 24000, oldRobux: 22500, bonus: '+ 1,500 more', price: '$199.99' },
  { robux: 11000, oldRobux: 10000, bonus: '+ 1,000 more', price: '$99.99' },
  { robux: 5250, oldRobux: 4500, bonus: '+ 750 more', price: '$49.99' },
  { robux: 3625, oldRobux: 3150, bonus: '+ 475 more', price: '$34.99' },
  { robux: 2000, oldRobux: 1700, bonus: '+ 300 more', price: '$19.99' },
];

const STANDARD_PACKAGES = [
  { robux: 1500, oldRobux: 1200, bonus: '+ 300 more', price: '$14.99' },
  { robux: 1000, oldRobux: 800, bonus: '+ 200 more', price: '$9.99' },
  { robux: 500, oldRobux: 400, bonus: '+ 100 more', price: '$4.99' },
];

const AVATAR_STYLES = ['dark', 'red', 'blue', 'tan', 'purple', 'green', 'orange'];

// ============================================================================
// 2. UTILITIES & LIVE ROBLOX API (VIA ROPROXY)
// ============================================================================

function formatNum(n) {
  return new Intl.NumberFormat('en-US').format(n);
}

function loadLS(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveLS(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function pickStyle(seed) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return AVATAR_STYLES[Math.abs(hash) % AVATAR_STYLES.length];
}

async function fetchRobloxHeadshots(userIds, signal) {
  if (!userIds || userIds.length === 0) return {};
  try {
    const url = `https://thumbnails.roproxy.com/v1/users/avatar-headshot?userIds=${userIds.join(
      ','
    )}&size=150x150&format=Png&isCircular=false`;
    const res = await fetch(url, { signal });
    if (!res.ok) return {};
    const json = await res.json();
    const map = {};
    for (const item of json?.data ?? []) {
      if (item?.targetId && item?.imageUrl) {
        map[item.targetId] = item.imageUrl;
      }
    }
    return map;
  } catch {
    return {};
  }
}

async function lookupExactRobloxUsers(usernames, signal) {
  const cleanNames = usernames
    .map((u) => u.trim().replace(/^@/, ''))
    .filter((u) => u.length >= 2 && !/\s/.test(u));
  if (cleanNames.length === 0) return [];

  try {
    const res = await fetch(
      `/api/roblox?action=users&names=${encodeURIComponent(cleanNames.join(','))}`,
      { signal }
    );
    if (!res.ok) return [];
    const json = await res.json();
    return (json?.users ?? []).map((u) => ({
      ...u,
      hasPlus: (u.robloxId || 0) % 3 === 0,
      avatarStyle: pickStyle(u.username),
    }));
  } catch {
    return [];
  }
}

async function searchRobloxUsers(query, signal) {
  const clean = query.trim().replace(/^@/, '');
  if (clean.length < 2) return [];

  try {
    const res = await fetch(
      `/api/roblox?action=search&q=${encodeURIComponent(clean)}`,
      { signal }
    );
    if (!res.ok) return [];
    const json = await res.json();
    return (json?.users ?? []).map((u) => ({
      ...u,
      hasPlus: (u.robloxId || 0) % 3 === 0,
      avatarStyle: pickStyle(u.username),
    }));
  } catch {
    return [];
  }
}

// ============================================================================
// 3. EXACT ROBLOX SVG ICONS & AVATARS
// ============================================================================

/** Official Roblox wordmark with tilted square O and #191A1E inner cutout */
function RobloxWordmark() {
  return (
    <div className="flex items-center select-none font-extrabold text-[19px] tracking-[-0.03em] text-white leading-none">
      <span>R</span>
      <svg
        viewBox="0 0 24 24"
        className="w-[17px] h-[17px] mx-[1px] -mt-[1px]"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="5"
          y="2.5"
          width="16"
          height="16"
          rx="1.1"
          transform="rotate(14 5 2.5)"
          fill="#FFFFFF"
        />
        <rect
          x="10.2"
          y="8.4"
          width="4.4"
          height="4.4"
          rx="0.4"
          transform="rotate(14 10.2 8.4)"
          fill="#191A1E"
        />
      </svg>
      <span>BLOX</span>
    </div>
  );
}

/**
 * Exact official Roblox Robux currency symbol:
 * Vertical regular hexagon (pointy top & bottom, flat vertical left & right sides)
 * with slightly rounded corners, thick outer hexagonal stroke, subtle inner
 * hexagonal ring, and a crisp solid centered square.
 */
function RobuxIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Outer vertical regular hexagon with slightly rounded corners */}
      <path
        d="M10.95 1.85C11.6 1.48 12.4 1.48 13.05 1.85L19.95 5.83C20.6 6.21 21 6.9 21 7.65V16.35C21 17.1 20.6 17.79 19.95 18.17L13.05 22.15C12.4 22.52 11.6 22.52 10.95 22.15L4.05 18.17C3.4 17.79 3 17.1 3 16.35V7.65C3 6.9 3.4 6.21 4.05 5.83L10.95 1.85Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Subtle inner hexagonal ring */}
      <path
        d="M11.3 4.8C11.73 4.55 12.27 4.55 12.7 4.8L17.45 7.55C17.88 7.8 18.15 8.26 18.15 8.76V15.24C18.15 15.74 17.88 16.2 17.45 16.45L12.7 19.2C12.27 19.45 11.73 19.45 11.3 19.2L6.55 16.45C6.12 16.2 5.85 15.74 5.85 15.24V8.76C5.85 8.26 6.12 7.8 6.55 7.55L11.3 4.8Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
        strokeOpacity="0.65"
      />
      {/* Crisp solid centered square */}
      <rect x="9.35" y="9.35" width="5.3" height="5.3" rx="0.85" fill="currentColor" />
    </svg>
  );
}

/**
 * Exact official Roblox Plus / Premium badge icon:
 * Crisp circular ring containing the authentic geometric Roblox "P" emblem.
 */
function PlusHexIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Crisp outer circular ring */}
      <circle
        cx="12"
        cy="12"
        r="9.75"
        stroke="currentColor"
        strokeWidth="2.1"
      />
      {/* Authentic geometric Roblox "P" emblem with clean negative space */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M8.5 7H13.4C15.55 7 17.1 8.42 17.1 10.45C17.1 12.48 15.55 13.9 13.4 13.9H11.15V17.2H8.5V7ZM11.15 9.25V11.65H13.15C13.98 11.65 14.5 11.18 14.5 10.45C14.5 9.72 13.98 9.25 13.15 9.25H11.15Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Logged-in profile avatar with real headshot or straw-hat fallback */
function ProfileAvatar({ profile, size = 'md' }) {
  const [imgErr, setImgErr] = useState(false);
  const cls = size === 'sm' ? 'w-7 h-7' : 'w-10 h-10';

  useEffect(() => {
    setImgErr(false);
  }, [profile.avatarUrl]);

  if (profile.avatarUrl && !imgErr) {
    return (
      <div
        className={`${cls} rounded-full overflow-hidden shrink-0 border border-white/15 bg-[#2A2D34]`}
      >
        <img
          src={profile.avatarUrl}
          alt={profile.displayName}
          onError={() => setImgErr(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${cls} rounded-full overflow-hidden shrink-0 border border-white/15 bg-[#2B2520] flex items-center justify-center`}
    >
      <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
        <rect width="48" height="48" fill="#3B312B" />
        <ellipse cx="24" cy="17" rx="20" ry="7" fill="#D9A84E" />
        <path d="M12 16 C12 7, 36 7, 36 16 Z" fill="#E6B85C" />
        <rect x="12" y="13.5" width="24" height="3" fill="#B91C1C" />
        <circle cx="24" cy="27" r="10.5" fill="#F1C29B" />
        <path d="M13 24 C15 17, 33 17, 35 24 C31 20, 17 20, 13 24 Z" fill="#18181B" />
        <circle cx="20" cy="26" r="1.4" fill="#111" />
        <circle cx="28" cy="26" r="1.4" fill="#111" />
        <path
          d="M19 30.5 Q24 35.5 29 30.5 Z"
          fill="#FFFFFF"
          stroke="#18181B"
          strokeWidth="1"
        />
        <path d="M9 48 C11 39, 37 39, 39 48 Z" fill="#991B1B" />
      </svg>
    </div>
  );
}

/** Circular user headshot with real Roblox avatar or stylized Roblox SVG fallback */
function UserAvatar({ user, size = 'md' }) {
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
  }, [user.avatarUrl]);

  const sizeCls =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';

  if (user.avatarUrl && !imgErr) {
    return (
      <div
        className={`${sizeCls} rounded-full overflow-hidden shrink-0 border border-white/10 bg-[#2A2D34]`}
      >
        <img
          src={user.avatarUrl}
          alt={user.username}
          onError={() => setImgErr(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const themes = {
    dark: { bg: '#2A2D34', head: '#E5E7EB', hat: '#18181B', shirt: '#111827' },
    red: { bg: '#2E2326', head: '#F3F4F6', hat: '#DC2626', shirt: '#991B1B' },
    blue: { bg: '#262C36', head: '#E2E8F0', hat: '#2563EB', shirt: '#1D4ED8' },
    tan: { bg: '#2C2A28', head: '#E8B892', hat: '#1F2937', shirt: '#374151' },
    purple: { bg: '#2A2535', head: '#F3E8FF', hat: '#7C3AED', shirt: '#5B21B6' },
    green: { bg: '#222F29', head: '#ECFDF5', hat: '#059669', shirt: '#047857' },
    orange: { bg: '#302721', head: '#FFEDD5', hat: '#EA580C', shirt: '#C2410C' },
  };
  const t = themes[user.avatarStyle] || themes.dark;

  return (
    <div
      className={`${sizeCls} rounded-full overflow-hidden shrink-0 border border-white/10`}
      style={{ backgroundColor: t.bg }}
    >
      <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
        <rect width="48" height="48" fill={t.bg} />
        <rect x="15" y="13" width="18" height="19" rx="6" fill={t.head} />
        <path d="M13 18 C13 9, 35 9, 35 18 Z" fill={t.hat} />
        <circle cx="20.5" cy="22.5" r="1.3" fill="#18181B" />
        <circle cx="27.5" cy="22.5" r="1.3" fill="#18181B" />
        <path
          d="M21 26.5 Q24 29 27 26.5"
          stroke="#18181B"
          strokeWidth="1.4"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M10 48 C11 36, 37 36, 38 48 Z" fill={t.shirt} />
      </svg>
    </div>
  );
}

// ============================================================================
// 4. MAIN APPLICATION
// ============================================================================

export default function App() {
  const [profile, setProfile] = useState(() =>
    loadLS(STORAGE_KEYS.PROFILE, DEFAULT_PROFILE)
  );
  const [balance, setBalance] = useState(() =>
    loadLS(STORAGE_KEYS.BALANCE, 9)
  );
  const [friends, setFriends] = useState(() =>
    loadLS(STORAGE_KEYS.FRIENDS, DEFAULT_FRIENDS)
  );
  const [history, setHistory] = useState(() =>
    loadLS(STORAGE_KEYS.HISTORY, [])
  );

  // Modals & UI states
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [balanceModalOpen, setBalanceModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  // Send Robux modal states
  const [friendSearch, setFriendSearch] = useState('');
  const [liveResults, setLiveResults] = useState([]);
  const [isSearchingRoblox, setIsSearchingRoblox] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [sendAmount, setSendAmount] = useState('');
  const [sendNote, setSendNote] = useState('');
  const [sendError, setSendError] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [lastSentBanner, setLastSentBanner] = useState(null);

  // Settings modal inputs
  const [balanceInput, setBalanceInput] = useState(String(balance));
  const [profileUsernameInput, setProfileUsernameInput] = useState(profile.username);
  const [customAvatarUrlInput, setCustomAvatarUrlInput] = useState(profile.avatarUrl || '');
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [quickAddUsername, setQuickAddUsername] = useState('');

  const searchInputRef = useRef(null);

  // Persist to localStorage
  useEffect(() => saveLS(STORAGE_KEYS.BALANCE, balance), [balance]);
  useEffect(() => saveLS(STORAGE_KEYS.FRIENDS, friends), [friends]);
  useEffect(() => saveLS(STORAGE_KEYS.HISTORY, history), [history]);
  useEffect(() => saveLS(STORAGE_KEYS.PROFILE, profile), [profile]);

  // Load Plus Jakarta Sans from Google Fonts
  useEffect(() => {
    const id = 'rblx-plus-jakarta-font';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  // Auto-fetch real Roblox avatar for @danielparent004 (Goata) on mount
  useEffect(() => {
    if (profile.avatarUrl) return;
    const controller = new AbortController();
    lookupExactRobloxUsers([profile.username], controller.signal).then((fetched) => {
      if (fetched[0]?.avatarUrl) {
        setProfile((prev) => ({
          ...prev,
          avatarUrl: fetched[0].avatarUrl,
        }));
      }
    });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hydrate default friends' real Roblox headshots on mount
  useEffect(() => {
    const missing = friends.filter((f) => !f.avatarUrl).map((f) => f.username);
    if (missing.length === 0) return;

    const controller = new AbortController();
    lookupExactRobloxUsers(missing, controller.signal).then((fetched) => {
      if (fetched.length === 0) return;
      const byLower = new Map(fetched.map((u) => [u.username.toLowerCase(), u]));
      setFriends((prev) =>
        prev.map((f) => {
          const match = byLower.get(f.username.toLowerCase());
          if (!match) return f;
          return {
            ...f,
            robloxId: match.robloxId,
            displayName: match.displayName,
            avatarUrl: match.avatarUrl,
            hasVerifiedBadge: match.hasVerifiedBadge,
          };
        })
      );
    });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced (300ms) live Roblox username search in Send Robux modal
  useEffect(() => {
    const q = friendSearch.trim().replace(/^@/, '');
    if (!sendModalOpen || selectedFriend || q.length < 2) {
      setLiveResults([]);
      setIsSearchingRoblox(false);
      return;
    }

    const controller = new AbortController();
    setIsSearchingRoblox(true);

    const timer = window.setTimeout(async () => {
      const results = await searchRobloxUsers(q, controller.signal);
      if (!controller.signal.aborted) {
        setLiveResults(results);
        setIsSearchingRoblox(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [friendSearch, sendModalOpen, selectedFriend]);

  const showToast = (msg) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  // Filtered local friends
  const filteredFriends = useMemo(() => {
    const q = friendSearch.trim().replace(/^@/, '').toLowerCase();
    if (!q) return friends;
    return friends.filter(
      (f) =>
        f.username.toLowerCase().includes(q) ||
        (f.displayName && f.displayName.toLowerCase().includes(q))
    );
  }, [friends, friendSearch]);

  // Deduplicate live Roblox results against local friends
  const uniqueLiveResults = useMemo(() => {
    const friendSet = new Set(friends.map((f) => f.username.toLowerCase()));
    return liveResults.filter((u) => !friendSet.has(u.username.toLowerCase()));
  }, [liveResults, friends]);

  const exactMatchExists = useMemo(() => {
    const q = friendSearch.trim().replace(/^@/, '').toLowerCase();
    if (!q) return true;
    return (
      friends.some((f) => f.username.toLowerCase() === q) ||
      liveResults.some((u) => u.username.toLowerCase() === q)
    );
  }, [friends, liveResults, friendSearch]);

  const selectUserForSend = (user) => {
    setFriends((prev) => {
      const idx = prev.findIndex(
        (f) => f.username.toLowerCase() === user.username.toLowerCase()
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], ...user };
        return copy;
      }
      return [user, ...prev];
    });
    setSelectedFriend(user);
    setSendError(null);
  };

  const handleAddManualFriend = async (rawName, autoSelect = true) => {
    const clean = rawName.trim().replace(/^@/, '');
    if (clean.length < 2) return;

    const existing = friends.find(
      (f) => f.username.toLowerCase() === clean.toLowerCase()
    );
    if (existing) {
      if (autoSelect) setSelectedFriend(existing);
      return;
    }

    const fetched = await lookupExactRobloxUsers([clean]);
    const created = fetched[0] ?? {
      id: `f_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      username: clean,
      displayName: clean,
      hasPlus: clean.length % 2 === 0,
      avatarStyle: pickStyle(clean),
    };

    setFriends((prev) => [created, ...prev]);
    setFriendSearch('');
    if (autoSelect) {
      setSelectedFriend(created);
    } else {
      showToast(`Added ${created.username} to My friends`);
    }
  };

  const openSendModal = () => {
    setSelectedFriend(null);
    setFriendSearch('');
    setSendAmount('');
    setSendNote('');
    setSendError(null);
    setIsSending(false);
    setSendModalOpen(true);
  };

  const openBalanceModal = () => {
    setBalanceInput(String(balance));
    setProfileUsernameInput(profile.username);
    setCustomAvatarUrlInput(profile.avatarUrl || '');
    setBalanceModalOpen(true);
  };

  const handleSaveBalance = (e) => {
    e.preventDefault();
    const cleaned = parseInt(balanceInput.replace(/[^0-9]/g, ''), 10);
    if (!Number.isNaN(cleaned) && cleaned >= 0) {
      setBalance(cleaned);
      showToast(`Robux balance updated to ${formatNum(cleaned)}`);
    }
    setBalanceModalOpen(false);
  };

  const handleSyncProfile = async (e) => {
    e.preventDefault();
    const clean = profileUsernameInput.trim().replace(/^@/, '');
    if (clean.length < 2) return;
    setIsLoadingProfile(true);
    const fetched = await lookupExactRobloxUsers([clean]);
    setIsLoadingProfile(false);
    if (fetched[0]) {
      setProfile({
        displayName:
          clean.toLowerCase() === 'danielparent004'
            ? 'Goata'
            : fetched[0].displayName || fetched[0].username,
        username: fetched[0].username,
        avatarUrl: fetched[0].avatarUrl,
      });
      setCustomAvatarUrlInput(fetched[0].avatarUrl || '');
      showToast(`Synced Roblox avatar for @${fetched[0].username}`);
    } else {
      setProfile({
        displayName: clean,
        username: clean,
        avatarUrl: undefined,
      });
      showToast(`Updated account name to ${clean}`);
    }
  };

  const handleSaveCustomAvatarUrl = (e) => {
    e.preventDefault();
    const trimmed = customAvatarUrlInput.trim();
    setProfile((prev) => ({
      ...prev,
      avatarUrl: trimmed || undefined,
    }));
    showToast(trimmed ? 'Custom avatar URL applied!' : 'Avatar reset to default');
  };

  const handleAddFriendOnly = (user) => {
    setFriends((prev) => {
      const exists = prev.some(
        (f) => f.username.toLowerCase() === user.username.toLowerCase()
      );
      if (exists) return prev;
      return [user, ...prev];
    });
    showToast(`Added ${user.username} to My friends`);
  };

  const handleBuyPackage = (robux) => {
    setBalance((prev) => prev + robux);
    showToast(`+${formatNum(robux)} Robux added to your balance!`);
  };

  const handleConfirmSend = (e) => {
    e.preventDefault();
    if (!selectedFriend) return;
    setSendError(null);

    const amt = parseInt(sendAmount.replace(/[^0-9]/g, ''), 10);
    if (!amt || amt <= 0) {
      setSendError('Enter a valid Robux amount greater than 0.');
      return;
    }
    if (amt > balance) {
      setSendError(
        `Insufficient Robux. Click your balance (${formatNum(balance)}) to add more.`
      );
      return;
    }

    const recipientName = selectedFriend.username;
    const recipientDisplay = selectedFriend.displayName || selectedFriend.username;
    const recipientAvatar = selectedFriend.avatarUrl;

    setIsSending(true);
    window.setTimeout(() => {
      const tx = {
        id: `RBLX-${Math.floor(1000000 + Math.random() * 9000000)}`,
        recipient: recipientName,
        recipientDisplayName: recipientDisplay,
        recipientAvatarUrl: recipientAvatar,
        amount: amt,
        note: sendNote.trim(),
        timestamp: new Date().toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        }),
      };

      setBalance((prev) => Math.max(0, prev - amt));
      setHistory((prev) => [tx, ...prev]);
      setIsSending(false);

      // Immediately return to Step 1 (search screen) with confirmation banner under search box
      setSelectedFriend(null);
      setFriendSearch('');
      setSendAmount('');
      setSendNote('');
      setLastSentBanner({ amount: amt, username: recipientName });

      window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
    }, 600);
  };

  // Displayed friend count starts at 41 with the 6 default friends
  const displayedFriendCount = 35 + friends.length;

  const sidebarItems = [
    { label: 'Home', icon: Home },
    { label: 'Profile', icon: User },
    { label: 'Roblox Plus', icon: PlusHexIcon },
    { label: 'Messages', icon: MessageSquare, badge: '2' },
    { label: 'Friends', icon: Users, onClick: openSendModal },
    { label: 'Avatar', icon: Shirt },
    { label: 'Inventory', icon: Backpack },
    { label: 'Trade', icon: ArrowLeftRight },
    { label: 'Communities', icon: Building2 },
    { label: 'Newsroom', icon: Newspaper },
    { label: 'Official Store', icon: Store },
    { label: 'Buy Gift Cards', icon: Gift },
  ];

  return (
    <div
      className="min-h-screen bg-[#121215] text-[#F7F7F8] flex flex-col selection:bg-[#335FFF] selection:text-white"
      style={{
        fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* ====================================================================
          TOP NAVIGATION BAR (44px, #191A1E, border-b #272930)
         ==================================================================== */}
      <header className="sticky top-0 z-40 h-[44px] bg-[#191A1E] border-b border-[#272930] px-3 sm:px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 lg:gap-6 min-w-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen((p) => !p)}
            className="lg:hidden p-1.5 rounded-md text-[#B8BCC6] hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Toggle Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="cursor-pointer shrink-0"
          >
            <RobloxWordmark />
          </button>

          <nav className="hidden md:flex items-center gap-5 text-[14px] font-semibold text-[#D5D7DD]">
            <button type="button" className="hover:text-white transition-colors cursor-pointer">
              Charts
            </button>
            <button type="button" className="hover:text-white transition-colors cursor-pointer">
              Marketplace
            </button>
            <button type="button" className="hover:text-white transition-colors cursor-pointer">
              Create
            </button>
            <button
              type="button"
              className="text-white font-bold border-b-2 border-white py-[10px] -mb-[2px] cursor-pointer"
            >
              Robux
            </button>
          </nav>

          {/* Search Bar */}
          <div className="hidden sm:flex items-center relative w-52 md:w-64 lg:w-[270px]">
            <Search className="w-4 h-4 text-[#9A9EA9] absolute left-3 pointer-events-none" />
            <input
              type="text"
              placeholder="Search"
              onClick={openSendModal}
              readOnly
              className="w-full h-[30px] pl-9 pr-3 rounded-[8px] bg-[#121215] border border-[#272930] text-[13px] text-white placeholder:text-[#9A9EA9] focus:outline-none focus:border-[#5C6170] cursor-pointer"
            />
          </div>
        </div>

        {/* Right: User | Bell | Robux Balance | Settings */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          <button
            type="button"
            onClick={openBalanceModal}
            className="hidden sm:flex items-center gap-2 hover:bg-white/5 px-2 py-1 rounded-lg transition-colors cursor-pointer"
            title={`Account: ${profile.displayName} (@${profile.username})`}
          >
            <ProfileAvatar profile={profile} size="sm" />
            <span className="text-[13px] font-semibold text-white max-w-[110px] truncate">
              {profile.displayName}
            </span>
            <PlusHexIcon className="w-3.5 h-3.5 text-[#9A9EA9]" />
          </button>

          <button
            type="button"
            onClick={() => setHistoryModalOpen(true)}
            className="relative p-1.5 rounded-lg text-[#D5D7DD] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Sent Robux History"
          >
            <Bell className="w-[18px] h-[18px]" />
            {history.length > 0 && (
              <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-[#335FFF]" />
            )}
          </button>

          <button
            type="button"
            onClick={openBalanceModal}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            title="Customize Robux Balance"
          >
            <RobuxIcon className="w-[19px] h-[20px] text-white" />
            <span className="text-[14px] font-bold text-white tabular-nums">
              {formatNum(balance)}
            </span>
          </button>

          <button
            type="button"
            onClick={openBalanceModal}
            className="p-1.5 rounded-lg text-[#D5D7DD] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Account & Robux Settings"
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>
        </div>
      </header>

      {/* ====================================================================
          BODY LAYOUT: LEFT SIDEBAR + MAIN ROBUX PAGE
         ==================================================================== */}
      <div className="flex flex-1 min-h-0 relative">
        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/60 lg:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        {/* LEFT SIDEBAR (205px, #121215, border-r #23252C) */}
        <aside
          className={`fixed lg:sticky top-[44px] left-0 z-30 h-[calc(100vh-44px)] w-[205px] shrink-0 bg-[#121215] border-r border-[#23252C] flex flex-col justify-between overflow-y-auto transition-transform duration-200 ${
            mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="p-2.5 space-y-1">
            {/* Account Header */}
            <button
              type="button"
              onClick={openBalanceModal}
              className="w-full flex items-center justify-between gap-2 px-1.5 py-2 mb-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <ProfileAvatar profile={profile} size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-[14px] font-bold text-white truncate">
                      {profile.displayName}
                    </span>
                    <PlusHexIcon className="w-3.5 h-3.5 text-[#9A9EA9] shrink-0" />
                  </div>
                  <p className="text-[12px] text-[#9A9EA9] truncate">
                    @{profile.username}
                  </p>
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-[#9A9EA9] shrink-0" />
            </button>

            {/* Sidebar Nav */}
            <nav className="space-y-0.5">
              {sidebarItems.map((item) => {
                const IconComp = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setMobileSidebarOpen(false);
                      if (item.onClick) item.onClick();
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13.5px] font-medium text-[#E4E6EB] hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      <IconComp className="w-[18px] h-[18px] text-[#D5D7DD]" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#335FFF] text-white text-[11px] font-bold flex items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom CHECK OUT Promo Card */}
          <div className="p-2.5 pt-1">
            <div
              onClick={openBalanceModal}
              className="rounded-xl overflow-hidden border border-[#272930] bg-gradient-to-b from-[#1B1D24] via-[#14151A] to-white cursor-pointer"
            >
              <div className="h-20 relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#0B0C10] via-[#1C222B] to-[#0E1814]">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 blur-xl absolute -left-2 top-2" />
                <div className="w-12 h-12 rounded-2xl border-4 border-white/15 bg-black/70 rotate-12 shadow-2xl" />
                <div className="w-9 h-9 rounded-full border-2 border-emerald-400/40 bg-black/80 -ml-4 mt-4" />
              </div>
              <div className="bg-white py-1.5 text-center">
                <span className="text-[#121215] font-extrabold text-[14px] tracking-tight">
                  CHECK OUT
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* ==================================================================
            MAIN CONTENT AREA
           ================================================================== */}
        <main className="flex-1 min-w-0 relative overflow-x-hidden pb-20">
          {/* Subtle Wireframe Grid Mesh behind Hero */}
          <div
            className="absolute inset-x-0 top-0 h-[340px] pointer-events-none opacity-25"
            style={{
              backgroundImage:
                'radial-gradient(circle at 50% 25%, rgba(255,255,255,0.08) 0%, transparent 62%), linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
              backgroundSize: '100% 100%, 34px 34px, 34px 34px',
            }}
          />

          {/* Top-Right Floating Robux + Send Pill */}
          <div className="relative z-10 flex justify-end px-4 sm:px-7 pt-4">
            <div className="inline-flex items-center gap-3.5 pl-4 pr-2 py-1.5 rounded-full bg-[#191A1E] border border-[#272930] shadow-lg">
              <button
                type="button"
                onClick={openBalanceModal}
                className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
                title="Click to customize Robux balance"
              >
                <RobuxIcon className="w-5 h-[22px] text-white" />
                <span className="text-[17px] font-extrabold text-white tabular-nums leading-none">
                  {formatNum(balance)}
                </span>
              </button>

              <button
                type="button"
                onClick={openSendModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[10px] bg-[#2B2E36] hover:bg-[#363A44] active:bg-[#404552] text-white text-[13px] font-bold transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 stroke-[2.4]" />
                Send
              </button>
            </div>
          </div>

          <div className="relative z-10 max-w-[780px] mx-auto px-4 sm:px-6">
            {/* Hero */}
            <div className="text-center pt-5 pb-10 sm:pt-7 sm:pb-12">
              <h1 className="text-[32px] sm:text-[42px] font-extrabold tracking-tight text-white leading-[1.12]">
                Enjoy up to 25%
                <br />
                more Robux
              </h1>
            </div>

            {/* SECTION 1: NEW ON ROBLOX */}
            <section className="mb-10">
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2">
                  <PlusHexIcon className="w-5 h-5 text-[#D5D7DD]" />
                  <h2 className="text-[19px] font-bold text-white tracking-tight">
                    New on Roblox
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={openBalanceModal}
                  className="text-[13px] font-semibold text-[#D5D7DD] underline underline-offset-4 hover:text-white cursor-pointer"
                >
                  Learn more
                </button>
              </div>

              <div className="relative">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Card 1: Roblox Plus */}
                  <div className="bg-[#181A1F] border border-[#272930] rounded-2xl p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-[14px] font-bold text-white">
                          Roblox Plus
                        </span>
                        <span className="text-[13px] font-bold text-white">$4.99</span>
                      </div>

                      <ul className="space-y-3 text-[12px] text-[#C5C8D1] mb-5">
                        <li className="flex items-start gap-2.5">
                          <Tag className="w-4 h-4 text-[#9A9EA9] shrink-0 mt-0.5" />
                          <span>Up to 20% off on items and avatars</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <Gamepad2 className="w-4 h-4 text-[#9A9EA9] shrink-0 mt-0.5" />
                          <span>Free private servers</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <RobuxIcon className="w-4 h-[18px] text-[#9A9EA9] shrink-0 mt-0.5" />
                          <span>Send Robux for free</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <Paintbrush className="w-4 h-4 text-[#9A9EA9] shrink-0 mt-0.5" />
                          <span>Customize profile and app theme</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={openSendModal}
                      className="w-full h-10 rounded-[10px] bg-[#335FFF] hover:bg-[#2952E3] text-white text-[13px] font-bold transition-colors cursor-pointer"
                    >
                      $4.99/month
                    </button>
                  </div>

                  {/* Card 2: Plus 500 */}
                  <div className="bg-[#181A1F] border border-[#272930] rounded-2xl p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-[14px] font-bold text-white">Plus 500</span>
                        <div className="flex items-center gap-1.5 text-[13px]">
                          <span className="text-[#9A9EA9] line-through">$9.98</span>
                          <span className="font-bold text-white">$8.99</span>
                        </div>
                      </div>

                      <ul className="space-y-3 text-[12px] text-[#C5C8D1] mb-5">
                        <li className="flex items-center gap-2.5">
                          <PlusHexIcon className="w-4 h-4 text-[#9A9EA9] shrink-0" />
                          <span>Everything in Plus</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <RobuxIcon className="w-4 h-[18px] text-[#9A9EA9] shrink-0" />
                          <span>+500 Robux every month</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <PiggyBank className="w-4 h-4 text-[#9A9EA9] shrink-0" />
                          <span>$9.98 total value</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBuyPackage(500)}
                      className="w-full h-10 rounded-[10px] bg-[#2B2E36] hover:bg-[#363A44] text-white text-[13px] font-bold transition-colors cursor-pointer"
                    >
                      $8.99/month
                    </button>
                  </div>

                  {/* Card 3: Plus 1000 */}
                  <div className="bg-[#181A1F] border border-[#272930] rounded-2xl p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-[14px] font-bold text-white">Plus 1000</span>
                        <div className="flex items-center gap-1.5 text-[13px]">
                          <span className="text-[#9A9EA9] line-through">$14.98</span>
                          <span className="font-bold text-white">$12.99</span>
                        </div>
                      </div>

                      <ul className="space-y-3 text-[12px] text-[#C5C8D1] mb-5">
                        <li className="flex items-center gap-2.5">
                          <PlusHexIcon className="w-4 h-4 text-[#9A9EA9] shrink-0" />
                          <span>Everything in Plus</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <RobuxIcon className="w-4 h-[18px] text-[#9A9EA9] shrink-0" />
                          <span>+1,000 Robux every month</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <PiggyBank className="w-4 h-4 text-[#9A9EA9] shrink-0" />
                          <span>$14.98 total value</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBuyPackage(1000)}
                      className="w-full h-10 rounded-[10px] bg-[#2B2E36] hover:bg-[#363A44] text-white text-[13px] font-bold transition-colors cursor-pointer"
                    >
                      $12.99/month
                    </button>
                  </div>
                </div>

                {/* White Circular Carousel Arrow */}
                <button
                  type="button"
                  aria-label="Next"
                  className="hidden md:flex items-center justify-center w-9 h-9 rounded-full bg-white text-[#121215] shadow-lg absolute -right-4 top-1/2 -translate-y-1/2 hover:scale-105 transition-transform cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5 stroke-[2.5]" />
                </button>
              </div>
            </section>

            {/* SECTION 2: BONUS ITEM WE PICKED FOR YOU */}
            <section className="mb-9">
              <h2 className="text-[19px] font-bold text-white tracking-tight mb-3.5">
                Bonus item we picked for you
              </h2>

              <div className="bg-[#16181D] border border-[#272930] rounded-2xl overflow-hidden">
                {/* Atmospheric WW1 Entrenched Decoy Head Promotional Banner */}
                <div className="relative px-5 py-4 border-b border-[#272930] bg-gradient-to-r from-[#1A1A1E] via-[#23221C] to-[#1A1C16] flex items-center gap-4 overflow-hidden">
                  {/* Atmospheric WW1 Trench Horizon & Warm Glow SVG */}
                  <svg
                    viewBox="0 0 600 120"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none opacity-65"
                    aria-hidden="true"
                  >
                    <defs>
                      <radialGradient id="trenchGlow" cx="72%" cy="35%" r="55%">
                        <stop offset="0%" stopColor="#A67C52" stopOpacity="0.28" />
                        <stop offset="55%" stopColor="#4A3D2C" stopOpacity="0.12" />
                        <stop offset="100%" stopColor="#121316" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    <rect width="600" height="120" fill="url(#trenchGlow)" />
                    {/* Distant battlefield ridges & barbed wire posts */}
                    <path
                      d="M0 95 L90 82 L160 88 L260 72 L350 84 L460 66 L540 76 L600 68 L600 120 L0 120 Z"
                      fill="#141612"
                      fillOpacity="0.7"
                    />
                    <path
                      d="M0 108 L120 98 L240 104 L380 92 L500 100 L600 90 L600 120 L0 120 Z"
                      fill="#0E100E"
                      fillOpacity="0.85"
                    />
                  </svg>

                  {/* Stylized Dark 3D Geometric Props on Right */}
                  <div className="hidden sm:block absolute right-10 -top-3 w-32 h-24 bg-[#3D3529]/35 rotate-12 rounded-lg border border-white/10 shadow-xl pointer-events-none" />
                  <div className="hidden sm:block absolute right-32 top-4 w-20 h-20 bg-[#273628]/40 -rotate-6 rounded-lg border border-white/10 shadow-lg pointer-events-none" />

                  {/* Detailed Circular "Decoy Head" Item Thumbnail */}
                  <div className="w-[66px] h-[66px] rounded-full border-2 border-[#8C3B3B] bg-gradient-to-b from-[#2A2024] to-[#161318] flex items-center justify-center shrink-0 relative z-10 shadow-[0_0_18px_rgba(166,82,66,0.32)] overflow-hidden">
                    <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
                      <defs>
                        <radialGradient id="decoyBg" cx="50%" cy="40%" r="60%">
                          <stop offset="0%" stopColor="#4A3434" />
                          <stop offset="100%" stopColor="#171419" />
                        </radialGradient>
                      </defs>
                      <rect width="64" height="64" fill="url(#decoyBg)" />
                      {/* Wooden mounting stick */}
                      <rect x="29.5" y="40" width="5" height="24" rx="1.5" fill="#6B4C35" />
                      <rect x="30.5" y="40" width="1.5" height="24" fill="#8A6548" opacity="0.6" />
                      {/* Roblox blocky head */}
                      <rect x="21" y="21" width="22" height="21" rx="4.5" fill="#E3C7A8" stroke="#241D1A" strokeWidth="1.2" />
                      {/* Painted decoy face */}
                      <circle cx="27.5" cy="30.5" r="1.5" fill="#1E1B18" />
                      <circle cx="36.5" cy="30.5" r="1.5" fill="#1E1B18" />
                      <path d="M28 35.5 Q32 38 36 35.5" stroke="#1E1B18" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                      {/* WW1 Military Brodie Helmet */}
                      <path d="M13 24 C14 14, 50 14, 51 24 Z" fill="#465242" stroke="#1E241C" strokeWidth="1.3" />
                      <ellipse cx="32" cy="24" rx="20" ry="3.5" fill="#556350" stroke="#1E241C" strokeWidth="1.2" />
                      <path d="M22 18 Q32 14.5 42 18" stroke="#75856F" strokeWidth="1.2" fill="none" opacity="0.7" />
                    </svg>
                  </div>

                  <div className="relative z-10">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[15.5px] font-extrabold text-white tracking-[0.04em]">
                        ENTRENCHED
                      </span>
                      <span className="text-xs" aria-hidden="true">
                        🌹
                      </span>
                      <Info className="w-3.5 h-3.5 text-[#9A9EA9]" />
                    </div>
                    <p className="text-[13px] text-[#D0D3DC] font-medium mt-0.5">
                      Decoy Head
                    </p>
                  </div>
                </div>

                {/* 5 Bonus Tiers */}
                <div className="px-5 py-3 divide-y divide-white/[0.04]">
                  {BONUS_PACKAGES.map((pkg) => (
                    <div
                      key={pkg.robux}
                      className="py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-2 min-w-[115px]">
                          <RobuxIcon className="w-5 h-[22px] text-white shrink-0" />
                          <span className="text-[20px] font-extrabold text-white tabular-nums">
                            {formatNum(pkg.robux)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-[#9A9EA9] line-through text-[14px] font-semibold">
                          <RobuxIcon className="w-3.5 h-4 opacity-70" />
                          <span className="tabular-nums">{formatNum(pkg.oldRobux)}</span>
                        </div>

                        <span className="px-2.5 py-0.5 rounded-full bg-[#242730] text-[#C5C8D1] text-[11px] font-bold">
                          {pkg.bonus}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleBuyPackage(pkg.robux)}
                        className="w-full sm:w-44 h-10 rounded-[10px] bg-[#2B2E36] hover:bg-[#363A44] text-white text-[13px] font-bold transition-colors cursor-pointer shrink-0"
                      >
                        {pkg.price}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* SECTION 3: ROBUX PACKAGES */}
            <section>
              <h2 className="text-[19px] font-bold text-white tracking-tight mb-3.5">
                Robux packages
              </h2>

              <div className="bg-[#16181D] border border-[#272930] rounded-2xl px-5 py-3 divide-y divide-white/[0.04]">
                {STANDARD_PACKAGES.map((pkg) => (
                  <div
                    key={pkg.robux}
                    className="py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="flex items-center gap-2 min-w-[115px]">
                        <RobuxIcon className="w-5 h-[22px] text-white shrink-0" />
                        <span className="text-[20px] font-extrabold text-white tabular-nums">
                          {formatNum(pkg.robux)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-[#9A9EA9] line-through text-[14px] font-semibold">
                        <RobuxIcon className="w-3.5 h-4 opacity-70" />
                        <span className="tabular-nums">{formatNum(pkg.oldRobux)}</span>
                      </div>

                      <span className="px-2.5 py-0.5 rounded-full bg-[#242730] text-[#C5C8D1] text-[11px] font-bold">
                        {pkg.bonus}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBuyPackage(pkg.robux)}
                      className="w-full sm:w-44 h-10 rounded-[10px] bg-[#2B2E36] hover:bg-[#363A44] text-white text-[13px] font-bold transition-colors cursor-pointer shrink-0"
                    >
                      {pkg.price}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </main>
      </div>

      {/* BOTTOM-RIGHT FLOATING CHAT BAR */}
      <button
        type="button"
        onClick={() => setHistoryModalOpen(true)}
        className="fixed bottom-0 right-4 z-30 w-60 h-10 px-3.5 rounded-t-xl bg-[#191A1E] border border-b-0 border-[#272930] flex items-center justify-between shadow-2xl hover:bg-[#22252D] transition-colors cursor-pointer"
        title="View Sent Robux History"
      >
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-bold text-white">Chat</span>
          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#2B2E36] text-[#E4E6EB] text-[11px] font-bold flex items-center justify-center">
            {Math.max(1, history.length)}
          </span>
        </div>
        <SquarePen className="w-4 h-4 text-[#9A9EA9]" />
      </button>

      {/* TOAST NOTIFICATION */}
      {toastMsg && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl bg-[#23262F] border border-[#383C4A] text-white text-[13px] font-semibold shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#00D26A] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ====================================================================
          MODAL 1: SEND ROBUX (LIVE ROBLOX SEARCH + RETURN-TO-SEARCH BANNER)
         ==================================================================== */}
      {sendModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => !isSending && setSendModalOpen(false)}
        >
          <div
            className="w-full max-w-[430px] bg-[#181A1F] border border-[#272930] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 pt-4 pb-3">
              <div className="flex items-center gap-2">
                {selectedFriend && (
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => {
                      setSelectedFriend(null);
                      setSendError(null);
                    }}
                    className="p-1 -ml-1 rounded-lg text-[#B8BCC6] hover:text-white hover:bg-white/10 cursor-pointer"
                    aria-label="Back to search"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}
                <PlusHexIcon className="w-5 h-5 text-white" />
                <h2 className="text-[16px] font-bold text-white">Send Robux</h2>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={openBalanceModal}
                  className="flex items-center gap-1.5 text-[13px] font-bold text-white hover:opacity-80 cursor-pointer"
                  title="Customize Robux Balance"
                >
                  <RobuxIcon className="w-4 h-[18px] text-white" />
                  <span className="tabular-nums">{formatNum(balance)}</span>
                </button>
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() => setSendModalOpen(false)}
                  className="p-1 rounded-lg text-[#B8BCC6] hover:text-white hover:bg-white/10 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* STEP 1: SEARCH & PICK ROBLOX USER OR FRIEND */}
            {!selectedFriend && (
              <div className="px-5 pb-5 space-y-3.5">
                {/* Rounded Pill Search Input */}
                <div className="relative">
                  <Search className="w-4 h-4 text-[#9A9EA9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search Roblox username"
                    value={friendSearch}
                    onChange={(e) => setFriendSearch(e.target.value)}
                    autoFocus
                    className="w-full h-10 pl-10 pr-9 rounded-full bg-[#121215] border border-[#343742] text-[14px] text-white placeholder:text-[#9A9EA9] focus:outline-none focus:border-[#5C6170]"
                  />
                  {isSearchingRoblox ? (
                    <Loader2 className="w-4 h-4 text-[#9A9EA9] animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
                  ) : (
                    friendSearch && (
                      <button
                        type="button"
                        onClick={() => setFriendSearch('')}
                        className="p-0.5 rounded-full text-[#9A9EA9] hover:text-white absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                        aria-label="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>

                {/* GREEN CONFIRMATION BANNER DIRECTLY UNDERNEATH SEARCH TEXTBOX */}
                {lastSentBanner && (
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#00D26A]/12 border border-[#00D26A]/35 text-[13px] text-[#E8FFF3]">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="w-4 h-4 text-[#00D26A] shrink-0" />
                      <span className="truncate font-semibold">
                        Sent {formatNum(lastSentBanner.amount)} Robux to{' '}
                        <strong className="text-white">
                          {lastSentBanner.username}
                        </strong>
                        !
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLastSentBanner(null)}
                      className="p-0.5 rounded hover:bg-white/10 text-[#9ADBB8] hover:text-white cursor-pointer shrink-0"
                      aria-label="Dismiss"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="space-y-3 max-h-[310px] overflow-y-auto pr-1">
                  {/* LIVE ROBLOX USERS SECTION */}
                  {friendSearch.trim().length >= 2 && (
                    <div>
                      <p className="text-[12px] font-bold uppercase tracking-wider text-[#9A9EA9] mb-1.5 px-1">
                        Roblox Users
                      </p>

                      {isSearchingRoblox && uniqueLiveResults.length === 0 ? (
                        <div className="py-4 flex items-center justify-center gap-2 text-[13px] text-[#9A9EA9]">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Searching Roblox...</span>
                        </div>
                      ) : uniqueLiveResults.length > 0 ? (
                        <div className="space-y-1">
                          {uniqueLiveResults.map((user) => (
                            <div
                              key={user.id}
                              className="w-full flex items-center justify-between gap-2 px-2 py-2 rounded-xl hover:bg-white/[0.06] transition-colors group"
                            >
                              <button
                                type="button"
                                onClick={() => selectUserForSend(user)}
                                className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <UserAvatar user={user} size="md" />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[14px] font-bold text-white truncate">
                                      {user.displayName || user.username}
                                    </span>
                                    {user.hasVerifiedBadge && (
                                      <BadgeCheck className="w-4 h-4 text-[#335FFF] shrink-0" />
                                    )}
                                    {user.hasPlus && (
                                      <PlusHexIcon className="w-3.5 h-3.5 text-[#9A9EA9] shrink-0" />
                                    )}
                                  </div>
                                  <p className="text-[12px] text-[#9A9EA9] truncate">
                                    @{user.username}
                                  </p>
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddFriendOnly(user)}
                                className="px-3 py-1.5 rounded-lg bg-[#2B2E36] hover:bg-[#373B46] text-white text-[12px] font-bold transition-colors cursor-pointer shrink-0"
                              >
                                Add
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        !exactMatchExists && (
                          /* Neutral Grey Add-First Fallback Row (NOT blue) */
                          <div className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#262932] border border-[#343844]">
                            <button
                              type="button"
                              onClick={() => handleAddManualFriend(friendSearch, true)}
                              className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <div className="w-8 h-8 rounded-full bg-[#363A44] flex items-center justify-center shrink-0">
                                <UserPlus className="w-4 h-4 text-white" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[13px] font-bold text-white truncate">
                                  {friendSearch.trim().replace(/^@/, '')}
                                </p>
                                <p className="text-[11px] text-[#9A9EA9]">
                                  Click to send or Add to My friends
                                </p>
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAddManualFriend(friendSearch, false)}
                              className="px-3 py-1.5 rounded-lg bg-[#2B2E36] hover:bg-[#373B46] border border-[#3E4352] text-white text-[12px] font-bold transition-colors cursor-pointer shrink-0"
                            >
                              Add
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  )}

                  {/* MY FRIENDS (41) */}
                  <div>
                    <p className="text-[14px] font-bold text-white mb-2 px-1">
                      My friends ({displayedFriendCount})
                    </p>

                    {filteredFriends.length === 0 ? (
                      <div className="py-4 text-center text-[13px] text-[#9A9EA9]">
                        No matching friends in your list.
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {filteredFriends.map((friend) => (
                          <button
                            key={friend.id}
                            type="button"
                            onClick={() => selectUserForSend(friend)}
                            className="w-full flex items-center justify-between px-2 py-2 rounded-xl hover:bg-white/[0.06] transition-colors cursor-pointer text-left group"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <UserAvatar user={friend} size="md" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[14px] font-bold text-white truncate">
                                    {friend.displayName || friend.username}
                                  </span>
                                  {friend.hasVerifiedBadge && (
                                    <BadgeCheck className="w-4 h-4 text-[#335FFF] shrink-0" />
                                  )}
                                  {friend.hasPlus && (
                                    <PlusHexIcon className="w-3.5 h-3.5 text-[#9A9EA9] shrink-0" />
                                  )}
                                </div>
                                <p className="text-[12px] text-[#9A9EA9] truncate">
                                  @{friend.username}
                                </p>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#6B707D] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: ENTER ROBUX AMOUNT FOR SELECTED USER */}
            {selectedFriend && (
              <form onSubmit={handleConfirmSend} className="px-5 pb-5 space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#121215] border border-[#272930]">
                  <UserAvatar user={selectedFriend} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[15px] font-bold text-white truncate">
                        {selectedFriend.displayName || selectedFriend.username}
                      </span>
                      {selectedFriend.hasVerifiedBadge && (
                        <BadgeCheck className="w-4 h-4 text-[#335FFF] shrink-0" />
                      )}
                      {selectedFriend.hasPlus && (
                        <PlusHexIcon className="w-3.5 h-3.5 text-[#9A9EA9] shrink-0" />
                      )}
                    </div>
                    <p className="text-[12px] text-[#9A9EA9] truncate">
                      @{selectedFriend.username} · Free with Roblox Plus
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="modal-send-amt"
                      className="text-[12px] font-semibold text-[#B8BCC6]"
                    >
                      Amount
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setSendAmount(String(balance));
                        setSendError(null);
                      }}
                      className="text-[12px] font-semibold text-[#6E8FFF] hover:underline cursor-pointer"
                    >
                      Max: {formatNum(balance)}
                    </button>
                  </div>

                  <div className="relative">
                    <RobuxIcon className="w-5 h-[22px] text-white absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="modal-send-amt"
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      autoFocus
                      value={sendAmount}
                      onChange={(e) => {
                        setSendAmount(e.target.value.replace(/[^0-9]/g, ''));
                        setSendError(null);
                      }}
                      className="w-full h-12 pl-11 pr-4 rounded-xl bg-[#121215] border border-[#343742] text-[18px] font-extrabold text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-2 mt-2.5">
                    {[500, 1000, 2000, 5000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setSendAmount(String(preset));
                          setSendError(null);
                        }}
                        className="py-1.5 rounded-lg bg-[#2B2E36] hover:bg-[#363A44] text-[12px] font-bold text-[#E4E6EB] transition-colors cursor-pointer"
                      >
                        {formatNum(preset)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="modal-send-note"
                    className="block text-[12px] font-semibold text-[#B8BCC6] mb-1.5"
                  >
                    Message (optional)
                  </label>
                  <input
                    id="modal-send-note"
                    type="text"
                    placeholder="Add a note..."
                    maxLength={60}
                    value={sendNote}
                    onChange={(e) => setSendNote(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl bg-[#121215] border border-[#343742] text-[13px] text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
                  />
                </div>

                {sendError && (
                  <p className="text-[12px] font-medium text-red-400 bg-red-500/10 border border-red-500/25 rounded-xl px-3 py-2">
                    {sendError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSending}
                  className="w-full h-11 rounded-xl bg-[#335FFF] hover:bg-[#2952E3] text-white text-[14px] font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {isSending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending Robux...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      Send {sendAmount ? `${formatNum(Number(sendAmount))} ` : ''}Robux
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 2: ACCOUNT & ROBUX SETTINGS
         ==================================================================== */}
      {balanceModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setBalanceModalOpen(false)}
        >
          <div
            className="w-full max-w-[400px] bg-[#181A1F] border border-[#272930] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#272930]">
              <h2 className="text-[15px] font-bold text-white">
                Account &amp; Robux Settings
              </h2>
              <button
                type="button"
                onClick={() => setBalanceModalOpen(false)}
                className="p-1 rounded-lg text-[#B8BCC6] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
              {/* Custom Balance */}
              <form onSubmit={handleSaveBalance} className="space-y-3">
                <label
                  htmlFor="custom-robux-input"
                  className="block text-[12px] font-semibold text-[#B8BCC6]"
                >
                  Robux Balance
                </label>
                <div className="relative">
                  <RobuxIcon className="w-4 h-[18px] text-white absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="custom-robux-input"
                    type="text"
                    inputMode="numeric"
                    value={balanceInput}
                    onChange={(e) =>
                      setBalanceInput(e.target.value.replace(/[^0-9]/g, ''))
                    }
                    className="w-full h-11 pl-10 pr-3 rounded-xl bg-[#121215] border border-[#343742] text-[15px] font-bold text-white focus:outline-none focus:border-[#335FFF]"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[9, 2000, 24000, 100000, 1000000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBalanceInput(String(preset))}
                      className="px-2.5 py-1 rounded-lg bg-[#2B2E36] hover:bg-[#363A44] text-[12px] font-bold text-[#E4E6EB] cursor-pointer"
                    >
                      {formatNum(preset)}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#335FFF] hover:bg-[#2952E3] text-white text-[13px] font-bold cursor-pointer"
                >
                  Save Robux Balance
                </button>
              </form>

              {/* Sync Logged-in Roblox Account */}
              <form
                onSubmit={handleSyncProfile}
                className="pt-4 border-t border-[#272930] space-y-2.5"
              >
                <label
                  htmlFor="sync-profile-input"
                  className="block text-[12px] font-semibold text-[#B8BCC6]"
                >
                  Your Roblox Account (fetches real avatar)
                </label>
                <div className="flex gap-2">
                  <input
                    id="sync-profile-input"
                    type="text"
                    placeholder="Roblox username..."
                    value={profileUsernameInput}
                    onChange={(e) => setProfileUsernameInput(e.target.value)}
                    className="flex-1 h-10 px-3 rounded-xl bg-[#121215] border border-[#343742] text-[13px] text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
                  />
                  <button
                    type="submit"
                    disabled={isLoadingProfile}
                    className="px-4 h-10 rounded-xl bg-[#2B2E36] hover:bg-[#363A44] text-white text-[13px] font-bold cursor-pointer disabled:opacity-60"
                  >
                    {isLoadingProfile ? '...' : 'Sync'}
                  </button>
                </div>
              </form>

              {/* Paste Custom Avatar URL */}
              <form
                onSubmit={handleSaveCustomAvatarUrl}
                className="pt-4 border-t border-[#272930] space-y-2.5"
              >
                <label
                  htmlFor="custom-avatar-url"
                  className="block text-[12px] font-semibold text-[#B8BCC6]"
                >
                  Custom Avatar Image URL (optional)
                </label>
                <div className="flex gap-2">
                  <input
                    id="custom-avatar-url"
                    type="url"
                    placeholder="https://tr.rbxcdn.com/..."
                    value={customAvatarUrlInput}
                    onChange={(e) => setCustomAvatarUrlInput(e.target.value)}
                    className="flex-1 h-10 px-3 rounded-xl bg-[#121215] border border-[#343742] text-[13px] text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
                  />
                  <button
                    type="submit"
                    className="px-4 h-10 rounded-xl bg-[#2B2E36] hover:bg-[#363A44] text-white text-[13px] font-bold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </form>

              {/* Add Friend to My friends */}
              <div className="pt-4 border-t border-[#272930] space-y-2.5">
                <label
                  htmlFor="quick-add-friend"
                  className="block text-[12px] font-semibold text-[#B8BCC6]"
                >
                  Add Friend by Roblox Username
                </label>
                <div className="flex gap-2">
                  <input
                    id="quick-add-friend"
                    type="text"
                    placeholder="Friend's username..."
                    value={quickAddUsername}
                    onChange={(e) => setQuickAddUsername(e.target.value)}
                    className="flex-1 h-10 px-3 rounded-xl bg-[#121215] border border-[#343742] text-[13px] text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (quickAddUsername.trim().length >= 2) {
                        handleAddManualFriend(quickAddUsername, false);
                        setQuickAddUsername('');
                      }
                    }}
                    className="px-4 h-10 rounded-xl bg-[#2B2E36] hover:bg-[#363A44] text-white text-[13px] font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 3: SENT ROBUX HISTORY
         ==================================================================== */}
      {historyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setHistoryModalOpen(false)}
        >
          <div
            className="w-full max-w-[420px] bg-[#181A1F] border border-[#272930] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#272930]">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#B8BCC6]" />
                <h2 className="text-[15px] font-bold text-white">
                  Sent Robux History
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModalOpen(false)}
                className="p-1 rounded-lg text-[#B8BCC6] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 max-h-[340px] overflow-y-auto space-y-2">
              {history.length === 0 ? (
                <p className="py-10 text-center text-[13px] text-[#9A9EA9]">
                  No Robux sent yet. Click <strong>Send</strong> to transfer Robux to a friend.
                </p>
              ) : (
                history.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#121215] border border-[#272930]"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-white truncate">
                        Sent to {tx.recipient}
                      </p>
                      <p className="text-[11px] text-[#9A9EA9] truncate">
                        {tx.note || tx.id} · {tx.timestamp}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 text-[13px] font-extrabold text-white shrink-0">
                      <span>-</span>
                      <RobuxIcon className="w-3.5 h-4" />
                      <span className="tabular-nums">{formatNum(tx.amount)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {history.length > 0 && (
              <div className="px-4 py-3 border-t border-[#272930] flex justify-end">
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-red-400 hover:text-red-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear history
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
