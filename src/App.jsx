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
  Image as ImageIcon,
  RotateCcw,
} from 'lucide-react';

// ============================================================================
// 1. INITIAL DATA & STORAGE KEYS
// ============================================================================

const STORAGE_KEYS = {
  BALANCE: 'rblx_dark_balance_goata_v5',
  FRIENDS: 'rblx_dark_friends_goata_v5',
  HISTORY: 'rblx_dark_history_goata_v5',
  PROFILE: 'rblx_dark_profile_goata_v5',
  ASSETS: 'rblx_dark_assets_goata_v5',
};

const DEFAULT_PROFILE = {
  displayName: 'Goata',
  username: 'danielparent004',
  avatarUrl: '',
};

const DEFAULT_ASSETS = {
  // Official 2022 Roblox wordmark (inverted to crisp white in CSS)
  logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/7/7e/Roblox_Logo_2022.svg',
  logoInvert: true,
  robuxIconUrl: '',
  plusIconUrl: '',
  entrenchedIconUrl: '',
  entrenchedGamePassId: '',
};

// Real existing Roblox accounts used only as fallback if the user's real friends list is empty
const REAL_FALLBACK_USERNAMES = [
  'TomiRropa',
  'MJ_istheking',
  'Jayplayz',
  'KreekCraft',
  'Builderman',
  'Shedletsky',
  'Stickmasterluke',
  'Linkmon99',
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

// ============================================================================
// 2. UTILITIES & API CALLS (/api/roblox)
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
    // ignore storage quota errors
  }
}

async function fetchProfileAndFriends(username, signal) {
  try {
    const res = await fetch(
      `/api/roblox?action=friends&username=${encodeURIComponent(username)}`,
      { signal }
    );
    if (!res.ok) return null;
    const json = await res.json();
    return {
      profile: json?.profile || null,
      totalFriends: json?.totalFriends || 0,
      friends: (json?.friends || []).map((f) => ({
        ...f,
        hasPlus: (f.robloxId || 0) % 3 === 0,
      })),
    };
  } catch {
    return null;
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
    }));
  } catch {
    return [];
  }
}

async function fetchGamePassIcon(gamePassId) {
  const clean = String(gamePassId || '').replace(/[^0-9]/g, '');
  if (!clean) return null;
  try {
    const res = await fetch(`/api/roblox?action=gamepass&gamePassId=${clean}`);
    if (!res.ok) return null;
    const json = await res.json();
    return json?.imageUrl || null;
  } catch {
    return null;
  }
}

// ============================================================================
// 3. OFFICIAL ROBLOX LOGO, ICONS & AVATARS
// ============================================================================

const RobloxWordmark = ({ assets }) => {
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
  }, [assets.logoUrl]);

  if (assets.logoUrl && !imgErr) {
    return (
      <img
        src={assets.logoUrl}
        alt="Roblox"
        onError={() => setImgErr(true)}
        className={`h-[21px] w-auto object-contain select-none ${
          assets.logoInvert ? 'brightness-0 invert' : ''
        }`}
      />
    );
  }

  return (
    <div className="flex items-center select-none font-black text-[20px] tracking-[-0.04em] text-white leading-none">
      <span>R</span>
      <svg
        viewBox="0 0 24 24"
        className="w-[18px] h-[18px] mx-[1px]"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="5.5"
          y="2.2"
          width="15.5"
          height="15.5"
          rx="0.8"
          transform="rotate(14 5.5 2.2)"
          fill="#FFFFFF"
        />
        <rect
          x="10.4"
          y="8"
          width="4.2"
          height="4.2"
          rx="0.2"
          transform="rotate(14 10.4 8)"
          fill="#191B1F"
        />
      </svg>
      <span>BLOX</span>
    </div>
  );
};

const RobuxIcon = ({ className = 'w-5 h-5', customUrl = '' }) => {
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
  }, [customUrl]);

  if (customUrl && !imgErr) {
    return (
      <img
        src={customUrl}
        alt="Robux"
        onError={() => setImgErr(true)}
        className={`${className} object-contain shrink-0`}
      />
    );
  }

  // Official Roblox 2019-style rounded hexagon nut with inner hex & solid center square
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M10.75 2.25a2.5 2.5 0 0 1 2.5 0l6.45 3.72a2.5 2.5 0 0 1 1.25 2.17v7.44a2.5 2.5 0 0 1-1.25 2.17l-6.45 3.72a2.5 2.5 0 0 1-2.5 0l-6.45-3.72a2.5 2.5 0 0 1-1.25-2.17V8.14a2.5 2.5 0 0 1 1.25-2.17l6.45-3.72Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M12 5.45 17.65 8.7v6.6L12 18.55 6.35 15.3V8.7L12 5.45Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <rect x="9.35" y="9.35" width="5.3" height="5.3" rx="0.9" fill="currentColor" />
    </svg>
  );
};

const PlusBadgeIcon = ({ className = 'w-4 h-4', customUrl = '' }) => {
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
  }, [customUrl]);

  if (customUrl && !imgErr) {
    return (
      <img
        src={customUrl}
        alt="Roblox Plus"
        onError={() => setImgErr(true)}
        className={`${className} object-contain shrink-0`}
      />
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M9.3 16.6V7.5h3.55c1.85 0 3.05 1.02 3.05 2.78 0 1.78-1.2 2.82-3.05 2.82h-1.6v3.5H9.3Zm1.95-5.12h1.45c.82 0 1.28-.45 1.28-1.2 0-.74-.46-1.16-1.28-1.16h-1.45v2.36Z"
        fill="currentColor"
      />
    </svg>
  );
};

const AvatarCircle = ({ avatarUrl, name, size = 'md' }) => {
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
  }, [avatarUrl]);

  const sizeCls =
    size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-14 h-14' : 'w-10 h-10';

  if (avatarUrl && !imgErr) {
    return (
      <div
        className={`${sizeCls} rounded-full overflow-hidden shrink-0 border border-white/12 bg-[#23262F]`}
      >
        <img
          src={avatarUrl}
          alt={name}
          onError={() => setImgErr(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const initial = (name || '?').slice(0, 1).toUpperCase();
  return (
    <div
      className={`${sizeCls} rounded-full overflow-hidden shrink-0 border border-white/12 bg-[#2A2D36] flex items-center justify-center text-[13px] font-bold text-[#D5D7DD]`}
    >
      {initial}
    </div>
  );
};

// ============================================================================
// 4. MAIN APPLICATION
// ============================================================================

export default function App() {
  const [profile, setProfile] = useState(() =>
    loadLS(STORAGE_KEYS.PROFILE, DEFAULT_PROFILE)
  );
  const [assets, setAssets] = useState(() =>
    loadLS(STORAGE_KEYS.ASSETS, DEFAULT_ASSETS)
  );
  const [balance, setBalance] = useState(() =>
    loadLS(STORAGE_KEYS.BALANCE, 9)
  );
  const [friends, setFriends] = useState(() =>
    loadLS(STORAGE_KEYS.FRIENDS, [])
  );
  const [totalFriendsCount, setTotalFriendsCount] = useState(41);
  const [isLoadingFriends, setIsLoadingFriends] = useState(false);
  const [history, setHistory] = useState(() =>
    loadLS(STORAGE_KEYS.HISTORY, [])
  );

  // Modals & UI states
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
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

  // Settings form states
  const [balanceInput, setBalanceInput] = useState(String(balance));
  const [profileUsernameInput, setProfileUsernameInput] = useState(profile.username);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [quickAddUsername, setQuickAddUsername] = useState('');
  const [gamePassInput, setGamePassInput] = useState(assets.entrenchedGamePassId || '');
  const [isLoadingGamePass, setIsLoadingGamePass] = useState(false);

  const searchInputRef = useRef(null);

  // Persist to localStorage
  useEffect(() => saveLS(STORAGE_KEYS.BALANCE, balance), [balance]);
  useEffect(() => saveLS(STORAGE_KEYS.FRIENDS, friends), [friends]);
  useEffect(() => saveLS(STORAGE_KEYS.HISTORY, history), [history]);
  useEffect(() => saveLS(STORAGE_KEYS.PROFILE, profile), [profile]);
  useEffect(() => saveLS(STORAGE_KEYS.ASSETS, assets), [assets]);

  // Load Plus Jakarta Sans font
  useEffect(() => {
    const id = 'rblx-builder-font';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  // Auto-load REAL Roblox profile + REAL Roblox friends list for danielparent004
  useEffect(() => {
    const controller = new AbortController();
    setIsLoadingFriends(true);

    (async () => {
      const data = await fetchProfileAndFriends(profile.username, controller.signal);
      if (controller.signal.aborted) return;

      if (data?.profile) {
        setProfile((prev) => ({
          ...prev,
          displayName: data.profile.displayName || prev.displayName,
          username: data.profile.username || prev.username,
          avatarUrl: data.profile.avatarUrl || prev.avatarUrl,
        }));
      }

      if (data?.friends && data.friends.length > 0) {
        setTotalFriendsCount(data.totalFriends || data.friends.length);
        setFriends((prev) => {
          const existingMap = new Map(
            data.friends.map((f) => [f.username.toLowerCase(), f])
          );
          // Keep any manually added real users at top if not in friends list
          const extras = prev.filter(
            (p) => p.avatarUrl && !existingMap.has(p.username.toLowerCase())
          );
          return [...extras, ...data.friends];
        });
      } else {
        // Fallback to guaranteed real Roblox users with real avatars
        const fallbackUsers = await lookupExactRobloxUsers(
          REAL_FALLBACK_USERNAMES,
          controller.signal
        );
        if (!controller.signal.aborted && fallbackUsers.length > 0) {
          setFriends(fallbackUsers);
          setTotalFriendsCount(Math.max(41, fallbackUsers.length));
        }
      }
      setIsLoadingFriends(false);
    })();

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live debounced Roblox username search inside the Send modal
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
    }, 280);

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

  const filteredFriends = useMemo(() => {
    const q = friendSearch.trim().replace(/^@/, '').toLowerCase();
    if (!q) return friends;
    return friends.filter(
      (f) =>
        f.username.toLowerCase().includes(q) ||
        (f.displayName && f.displayName.toLowerCase().includes(q))
    );
  }, [friends, friendSearch]);

  const uniqueLiveResults = useMemo(() => {
    const friendSet = new Set(friends.map((f) => f.username.toLowerCase()));
    return liveResults.filter((u) => !friendSet.has(u.username.toLowerCase()));
  }, [liveResults, friends]);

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

  const handleAddFriendToList = (user, e) => {
    if (e) e.stopPropagation();
    setFriends((prev) => {
      if (prev.some((f) => f.username.toLowerCase() === user.username.toLowerCase())) {
        return prev;
      }
      return [user, ...prev];
    });
    setTotalFriendsCount((c) => c + 1);
    showToast(`Added ${user.username} to My friends`);
  };

  const handleQuickAddByUsername = async () => {
    const clean = quickAddUsername.trim().replace(/^@/, '');
    if (clean.length < 2) return;
    const fetched = await lookupExactRobloxUsers([clean]);
    if (fetched[0]) {
      handleAddFriendToList(fetched[0]);
      setQuickAddUsername('');
    } else {
      showToast(`Roblox user "${clean}" not found`);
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

  const openSettingsModal = () => {
    setBalanceInput(String(balance));
    setProfileUsernameInput(profile.username);
    setGamePassInput(assets.entrenchedGamePassId || '');
    setSettingsModalOpen(true);
  };

  const handleSaveBalance = (e) => {
    e.preventDefault();
    const cleaned = parseInt(balanceInput.replace(/[^0-9]/g, ''), 10);
    if (!Number.isNaN(cleaned) && cleaned >= 0) {
      setBalance(cleaned);
      showToast(`Robux balance updated to ${formatNum(cleaned)}`);
    }
  };

  const handleSyncProfile = async (e) => {
    e.preventDefault();
    const clean = profileUsernameInput.trim().replace(/^@/, '');
    if (clean.length < 2) return;
    setIsLoadingProfile(true);
    const data = await fetchProfileAndFriends(clean);
    setIsLoadingProfile(false);
    if (data?.profile) {
      setProfile({
        displayName: data.profile.displayName || data.profile.username,
        username: data.profile.username,
        avatarUrl: data.profile.avatarUrl || '',
      });
      if (data.friends && data.friends.length > 0) {
        setFriends(data.friends);
        setTotalFriendsCount(data.totalFriends || data.friends.length);
      }
      showToast(`Synced ${data.profile.displayName} & real friends!`);
    } else {
      showToast(`Could not find Roblox user "${clean}"`);
    }
  };

  const handleFetchGamePass = async () => {
    if (!gamePassInput.trim()) return;
    setIsLoadingGamePass(true);
    const url = await fetchGamePassIcon(gamePassInput);
    setIsLoadingGamePass(false);
    if (url) {
      setAssets((prev) => ({
        ...prev,
        entrenchedIconUrl: url,
        entrenchedGamePassId: gamePassInput.trim(),
      }));
      showToast('Entrenched Game Pass icon updated!');
    } else {
      showToast('Could not find Game Pass icon for that ID');
    }
  };

  const handleAssetFileUpload = (field) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setAssets((prev) => ({
        ...prev,
        [field]: dataUrl,
        ...(field === 'logoUrl' ? { logoInvert: false } : {}),
      }));
      showToast('Icon updated!');
    };
    reader.readAsDataURL(file);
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
    setIsSending(true);

    window.setTimeout(() => {
      const tx = {
        id: `RBLX-${Math.floor(1000000 + Math.random() * 9000000)}`,
        recipient: recipientName,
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

      // Return straight to Send search screen with confirmation under search box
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

  const sidebarItems = [
    { label: 'Home', icon: Home },
    { label: 'Profile', icon: User },
    {
      label: 'Roblox Plus',
      icon: (props) => <PlusBadgeIcon {...props} customUrl={assets.plusIconUrl} />,
    },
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
      className="min-h-screen bg-[#121215] text-white flex flex-col selection:bg-[#335FFF] selection:text-white"
      style={{
        fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* ====================================================================
          TOP NAVIGATION BAR
         ==================================================================== */}
      <header className="sticky top-0 z-40 h-11 bg-[#191B1F] border-b border-[#272A32] px-3 sm:px-4 flex items-center justify-between gap-3">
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
            className="cursor-pointer shrink-0 flex items-center"
          >
            <RobloxWordmark assets={assets} />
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

          <div className="hidden sm:flex items-center relative w-52 md:w-64 lg:w-[270px]">
            <Search className="w-4 h-4 text-[#8E929E] absolute left-3 pointer-events-none" />
            <input
              type="text"
              placeholder="Search"
              onClick={openSendModal}
              readOnly
              className="w-full h-[30px] pl-9 pr-3 rounded-[8px] bg-[#111216] border border-[#323540] text-[13px] text-white placeholder:text-[#8E929E] focus:outline-none focus:border-[#5C6170] cursor-pointer"
            />
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          <button
            type="button"
            onClick={openSettingsModal}
            className="hidden sm:flex items-center gap-2 hover:bg-white/5 px-2 py-1 rounded-lg transition-colors cursor-pointer"
            title={`Account: ${profile.displayName} (@${profile.username})`}
          >
            <AvatarCircle
              avatarUrl={profile.avatarUrl}
              name={profile.displayName}
              size="sm"
            />
            <span className="text-[13px] font-semibold text-white max-w-[110px] truncate">
              {profile.displayName}
            </span>
            <PlusBadgeIcon
              className="w-3.5 h-3.5 text-[#A5A9B5]"
              customUrl={assets.plusIconUrl}
            />
          </button>

          <button
            type="button"
            onClick={() => setHistoryModalOpen(true)}
            className="relative p-1.5 rounded-lg text-[#D5D7DD] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Notifications"
          >
            <Bell className="w-[18px] h-[18px]" />
            {history.length > 0 && (
              <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-[#335FFF]" />
            )}
          </button>

          <button
            type="button"
            onClick={openSettingsModal}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            title="Robux Balance"
          >
            <RobuxIcon
              className="w-[19px] h-[19px] text-white"
              customUrl={assets.robuxIconUrl}
            />
            <span className="text-[14px] font-bold text-white tabular-nums">
              {formatNum(balance)}
            </span>
          </button>

          <button
            type="button"
            onClick={openSettingsModal}
            className="p-1.5 rounded-lg text-[#D5D7DD] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Settings & Custom Icons"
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

        <aside
          className={`fixed lg:sticky top-11 left-0 z-30 h-[calc(100vh-2.75rem)] w-[205px] shrink-0 bg-[#121215] border-r border-[#23252C] flex flex-col justify-between overflow-y-auto transition-transform duration-200 ${
            mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="p-2.5 space-y-1">
            <button
              type="button"
              onClick={openSettingsModal}
              className="w-full flex items-center justify-between gap-2 px-1.5 py-2 mb-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <AvatarCircle
                  avatarUrl={profile.avatarUrl}
                  name={profile.displayName}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-[14px] font-bold text-white truncate">
                      {profile.displayName}
                    </span>
                    <PlusBadgeIcon
                      className="w-3.5 h-3.5 text-[#A5A9B5] shrink-0"
                      customUrl={assets.plusIconUrl}
                    />
                  </div>
                  <p className="text-[12px] text-[#9A9EA9] truncate">
                    @{profile.username}
                  </p>
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-[#9A9EA9] shrink-0" />
            </button>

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

          <div className="p-2.5 pt-1">
            <div
              onClick={openSettingsModal}
              className="rounded-xl overflow-hidden border border-[#2A2D36] bg-gradient-to-b from-[#1B1D24] via-[#14151A] to-white cursor-pointer"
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

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 min-w-0 relative overflow-x-hidden pb-20">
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
            <div className="inline-flex items-center gap-3.5 pl-4 pr-2 py-1.5 rounded-full bg-[#191B20] border border-[#2A2D35] shadow-lg">
              <button
                type="button"
                onClick={openSettingsModal}
                className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
              >
                <RobuxIcon
                  className="w-5 h-5 text-white"
                  customUrl={assets.robuxIconUrl}
                />
                <span className="text-[17px] font-extrabold text-white tabular-nums leading-none">
                  {formatNum(balance)}
                </span>
              </button>

              <button
                type="button"
                onClick={openSendModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[10px] bg-[#2D303A] hover:bg-[#3A3E4B] active:bg-[#434856] text-white text-[13px] font-bold transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 stroke-[2.4]" />
                Send
              </button>
            </div>
          </div>

          <div className="relative z-10 max-w-[780px] mx-auto px-4 sm:px-6">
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
                  <PlusBadgeIcon
                    className="w-5 h-5 text-[#D5D7DD]"
                    customUrl={assets.plusIconUrl}
                  />
                  <h2 className="text-[19px] font-bold text-white tracking-tight">
                    New on Roblox
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={openSettingsModal}
                  className="text-[13px] font-semibold text-[#D5D7DD] underline underline-offset-4 hover:text-white cursor-pointer"
                >
                  Learn more
                </button>
              </div>

              <div className="relative">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="bg-[#181A1F] border border-[#282B33] rounded-2xl p-4 flex flex-col justify-between">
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
                          <RobuxIcon
                            className="w-4 h-4 text-[#9A9EA9] shrink-0 mt-0.5"
                            customUrl={assets.robuxIconUrl}
                          />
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

                  <div className="bg-[#181A1F] border border-[#282B33] rounded-2xl p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-[14px] font-bold text-white">Plus 500</span>
                        <div className="flex items-center gap-1.5 text-[13px]">
                          <span className="text-[#8E929E] line-through">$9.98</span>
                          <span className="font-bold text-white">$8.99</span>
                        </div>
                      </div>

                      <ul className="space-y-3 text-[12px] text-[#C5C8D1] mb-5">
                        <li className="flex items-center gap-2.5">
                          <PlusBadgeIcon
                            className="w-4 h-4 text-[#9A9EA9] shrink-0"
                            customUrl={assets.plusIconUrl}
                          />
                          <span>Everything in Plus</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <RobuxIcon
                            className="w-4 h-4 text-[#9A9EA9] shrink-0"
                            customUrl={assets.robuxIconUrl}
                          />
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

                  <div className="bg-[#181A1F] border border-[#282B33] rounded-2xl p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-[14px] font-bold text-white">Plus 1000</span>
                        <div className="flex items-center gap-1.5 text-[13px]">
                          <span className="text-[#8E929E] line-through">$14.98</span>
                          <span className="font-bold text-white">$12.99</span>
                        </div>
                      </div>

                      <ul className="space-y-3 text-[12px] text-[#C5C8D1] mb-5">
                        <li className="flex items-center gap-2.5">
                          <PlusBadgeIcon
                            className="w-4 h-4 text-[#9A9EA9] shrink-0"
                            customUrl={assets.plusIconUrl}
                          />
                          <span>Everything in Plus</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <RobuxIcon
                            className="w-4 h-4 text-[#9A9EA9] shrink-0"
                            customUrl={assets.robuxIconUrl}
                          />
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

                <button
                  type="button"
                  aria-label="Next"
                  className="hidden md:flex items-center justify-center w-9 h-9 rounded-full bg-white text-[#121215] shadow-lg absolute -right-4 top-1/2 -translate-y-1/2 hover:scale-105 transition-transform cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5 stroke-[2.5]" />
                </button>
              </div>
            </section>

            {/* SECTION 2: BONUS ITEM (ENTRENCHED) */}
            <section className="mb-9">
              <h2 className="text-[19px] font-bold text-white tracking-tight mb-3.5">
                Bonus item we picked for you
              </h2>

              <div className="bg-[#16181D] border border-[#262932] rounded-2xl overflow-hidden">
                <div className="relative px-5 py-4 border-b border-[#252831] bg-gradient-to-r from-[#1D1B22] via-[#26211F] to-[#232018] flex items-center gap-4 overflow-hidden">
                  <div className="hidden sm:block absolute right-14 -top-4 w-36 h-28 bg-[#4A3B2C]/35 rotate-12 rounded-lg border border-white/5 pointer-events-none" />
                  <div className="hidden sm:block absolute right-36 top-2 w-24 h-24 bg-[#2F4531]/35 -rotate-6 rounded-lg border border-white/5 pointer-events-none" />

                  <button
                    type="button"
                    onClick={openSettingsModal}
                    title="Click to customize Entrenched Game Pass icon"
                    className="w-16 h-16 rounded-full border-2 border-[#7C2D36] bg-[#221824] flex items-center justify-center shrink-0 relative z-10 shadow-md overflow-hidden cursor-pointer"
                  >
                    {assets.entrenchedIconUrl ? (
                      <img
                        src={assets.entrenchedIconUrl}
                        alt="Decoy Head"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
                        <rect width="64" height="64" fill="#221922" />
                        <rect x="29" y="38" width="6" height="26" fill="#784E32" />
                        <rect x="21" y="23" width="22" height="19" rx="5" fill="#E6C9A8" />
                        <path d="M12 25 C14 14, 50 14, 52 25 Z" fill="#465242" />
                        <ellipse cx="32" cy="25" rx="22" ry="3.5" fill="#384234" />
                        <circle cx="27" cy="31" r="1.8" fill="#18181B" />
                        <circle cx="37" cy="31" r="1.8" fill="#18181B" />
                        <path
                          d="M27 36 Q32 39 37 36"
                          stroke="#18181B"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          fill="none"
                        />
                      </svg>
                    )}
                  </button>

                  <div className="relative z-10">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[15px] font-extrabold text-white tracking-wide">
                        ENTRENCHED
                      </span>
                      <span className="text-xs" aria-hidden="true">
                        🌹
                      </span>
                      <Info className="w-3.5 h-3.5 text-[#9A9EA9]" />
                    </div>
                    <p className="text-[13px] text-[#C5C8D1] mt-0.5">Decoy Head</p>
                  </div>
                </div>

                <div className="px-5 py-3 divide-y divide-white/[0.04]">
                  {BONUS_PACKAGES.map((pkg) => (
                    <div
                      key={pkg.robux}
                      className="py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-2 min-w-[110px]">
                          <RobuxIcon
                            className="w-5 h-5 text-white shrink-0"
                            customUrl={assets.robuxIconUrl}
                          />
                          <span className="text-[20px] font-extrabold text-white tabular-nums">
                            {formatNum(pkg.robux)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-[#8E929E] line-through text-[14px] font-semibold">
                          <RobuxIcon
                            className="w-3.5 h-3.5 opacity-70"
                            customUrl={assets.robuxIconUrl}
                          />
                          <span className="tabular-nums">{formatNum(pkg.oldRobux)}</span>
                        </div>

                        <span className="px-2.5 py-0.5 rounded-full bg-[#242730] text-[#C5C8D1] text-[11px] font-bold">
                          {pkg.bonus}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleBuyPackage(pkg.robux)}
                        className="w-full sm:w-44 h-10 rounded-[10px] bg-[#2B2E36] hover:bg-[#373B46] text-white text-[13px] font-bold transition-colors cursor-pointer shrink-0"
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

              <div className="bg-[#16181D] border border-[#262932] rounded-2xl px-5 py-3 divide-y divide-white/[0.04]">
                {STANDARD_PACKAGES.map((pkg) => (
                  <div
                    key={pkg.robux}
                    className="py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="flex items-center gap-2 min-w-[110px]">
                        <RobuxIcon
                          className="w-5 h-5 text-white shrink-0"
                          customUrl={assets.robuxIconUrl}
                        />
                        <span className="text-[20px] font-extrabold text-white tabular-nums">
                          {formatNum(pkg.robux)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-[#8E929E] line-through text-[14px] font-semibold">
                        <RobuxIcon
                          className="w-3.5 h-3.5 opacity-70"
                          customUrl={assets.robuxIconUrl}
                        />
                        <span className="tabular-nums">{formatNum(pkg.oldRobux)}</span>
                      </div>

                      <span className="px-2.5 py-0.5 rounded-full bg-[#242730] text-[#C5C8D1] text-[11px] font-bold">
                        {pkg.bonus}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBuyPackage(pkg.robux)}
                      className="w-full sm:w-44 h-10 rounded-[10px] bg-[#2B2E36] hover:bg-[#373B46] text-white text-[13px] font-bold transition-colors cursor-pointer shrink-0"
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
        className="fixed bottom-0 right-4 z-30 w-60 h-10 px-3.5 rounded-t-xl bg-[#1A1C22] border border-b-0 border-[#2C2F38] flex items-center justify-between shadow-2xl hover:bg-[#22252D] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-bold text-white">Chat</span>
          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#2E313B] text-[#E4E6EB] text-[11px] font-bold flex items-center justify-center">
            {Math.max(1, history.length)}
          </span>
        </div>
        <SquarePen className="w-4 h-4 text-[#B8BCC6]" />
      </button>

      {/* TOAST NOTIFICATION */}
      {toastMsg && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl bg-[#23262F] border border-[#383C4A] text-white text-[13px] font-semibold shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#00D26A] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ====================================================================
          MODAL 1: SEND ROBUX
         ==================================================================== */}
      {sendModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => !isSending && setSendModalOpen(false)}
        >
          <div
            className="w-full max-w-[430px] bg-[#1B1D22] border border-[#2C2F38] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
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
                <PlusBadgeIcon
                  className="w-5 h-5 text-white"
                  customUrl={assets.plusIconUrl}
                />
                <h2 className="text-[16px] font-bold text-white">Send Robux</h2>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={openSettingsModal}
                  className="flex items-center gap-1.5 text-[13px] font-bold text-white hover:opacity-80 cursor-pointer"
                >
                  <RobuxIcon
                    className="w-4 h-4 text-white"
                    customUrl={assets.robuxIconUrl}
                  />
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

            {/* STEP 1: SEARCH & REAL FRIENDS LIST */}
            {!selectedFriend && (
              <div className="px-5 pb-5 space-y-3.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#9A9EA9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search Roblox username"
                    value={friendSearch}
                    onChange={(e) => setFriendSearch(e.target.value)}
                    autoFocus
                    className="w-full h-10 pl-10 pr-9 rounded-full bg-[#14161A] border border-[#3A3E4A] text-[14px] text-white placeholder:text-[#8E929E] focus:outline-none focus:border-[#5C6170]"
                  />
                  {isSearchingRoblox ? (
                    <Loader2 className="w-4 h-4 text-[#8E929E] animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
                  ) : (
                    friendSearch && (
                      <button
                        type="button"
                        onClick={() => setFriendSearch('')}
                        className="p-0.5 rounded-full text-[#8E929E] hover:text-white absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                        aria-label="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>

                {/* CONFIRMATION BANNER UNDER SEARCH TEXTBOX */}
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

                <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                  {/* LIVE ROBLOX RESULTS */}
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
                              onClick={() => selectUserForSend(user)}
                              className="w-full flex items-center justify-between px-2 py-2 rounded-xl hover:bg-white/[0.06] transition-colors cursor-pointer text-left group"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <AvatarCircle
                                  avatarUrl={user.avatarUrl}
                                  name={user.displayName || user.username}
                                  size="md"
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[14px] font-bold text-white truncate">
                                      {user.displayName || user.username}
                                    </span>
                                    {user.hasVerifiedBadge && (
                                      <BadgeCheck className="w-4 h-4 text-[#335FFF] shrink-0" />
                                    )}
                                    {user.hasPlus && (
                                      <PlusBadgeIcon
                                        className="w-3.5 h-3.5 text-[#A5A9B5] shrink-0"
                                        customUrl={assets.plusIconUrl}
                                      />
                                    )}
                                  </div>
                                  <p className="text-[12px] text-[#9A9EA9] truncate">
                                    @{user.username}
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => handleAddFriendToList(user, e)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2B2E36] hover:bg-[#3A3E4B] text-[#E4E6EB] text-[12px] font-bold cursor-pointer shrink-0"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                Add
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="py-3 text-center text-[13px] text-[#9A9EA9]">
                          No Roblox users found for &ldquo;{friendSearch.trim()}&rdquo;
                        </p>
                      )}
                    </div>
                  )}

                  {/* REAL MY FRIENDS LIST */}
                  <div>
                    <p className="text-[14px] font-bold text-white mb-2 px-1">
                      My friends ({totalFriendsCount})
                    </p>

                    {isLoadingFriends && friends.length === 0 ? (
                      <div className="py-6 flex items-center justify-center gap-2 text-[13px] text-[#9A9EA9]">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Loading real Roblox friends...</span>
                      </div>
                    ) : filteredFriends.length === 0 ? (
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
                              <AvatarCircle
                                avatarUrl={friend.avatarUrl}
                                name={friend.displayName || friend.username}
                                size="md"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[14px] font-bold text-white truncate">
                                    {friend.displayName || friend.username}
                                  </span>
                                  {friend.hasVerifiedBadge && (
                                    <BadgeCheck className="w-4 h-4 text-[#335FFF] shrink-0" />
                                  )}
                                  {friend.hasPlus && (
                                    <PlusBadgeIcon
                                      className="w-3.5 h-3.5 text-[#A5A9B5] shrink-0"
                                      customUrl={assets.plusIconUrl}
                                    />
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

            {/* STEP 2: ENTER AMOUNT */}
            {selectedFriend && (
              <form onSubmit={handleConfirmSend} className="px-5 pb-5 space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#14161A] border border-[#2A2D36]">
                  <AvatarCircle
                    avatarUrl={selectedFriend.avatarUrl}
                    name={selectedFriend.displayName || selectedFriend.username}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[15px] font-bold text-white truncate">
                        {selectedFriend.displayName || selectedFriend.username}
                      </span>
                      {selectedFriend.hasVerifiedBadge && (
                        <BadgeCheck className="w-4 h-4 text-[#335FFF] shrink-0" />
                      )}
                      {selectedFriend.hasPlus && (
                        <PlusBadgeIcon
                          className="w-3.5 h-3.5 text-[#A5A9B5] shrink-0"
                          customUrl={assets.plusIconUrl}
                        />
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
                    <RobuxIcon
                      className="w-5 h-5 text-white absolute left-3.5 top-1/2 -translate-y-1/2"
                      customUrl={assets.robuxIconUrl}
                    />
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
                      className="w-full h-12 pl-11 pr-4 rounded-xl bg-[#14161A] border border-[#3A3E4A] text-[18px] font-extrabold text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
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
                        className="py-1.5 rounded-lg bg-[#262932] hover:bg-[#323642] text-[12px] font-bold text-[#E4E6EB] transition-colors cursor-pointer"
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
                    className="w-full h-10 px-3.5 rounded-xl bg-[#14161A] border border-[#3A3E4A] text-[13px] text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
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
          MODAL 2: SETTINGS (BALANCE, ACCOUNT SYNC & CUSTOM OFFICIAL ICONS)
         ==================================================================== */}
      {settingsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setSettingsModalOpen(false)}
        >
          <div
            className="w-full max-w-[440px] bg-[#1B1D22] border border-[#2C2F38] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#2A2D36]">
              <h2 className="text-[15px] font-bold text-white">
                Account, Robux &amp; Custom Icons
              </h2>
              <button
                type="button"
                onClick={() => setSettingsModalOpen(false)}
                className="p-1 rounded-lg text-[#B8BCC6] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[82vh] overflow-y-auto">
              {/* Custom Robux Balance */}
              <form onSubmit={handleSaveBalance} className="space-y-3">
                <label
                  htmlFor="custom-robux-input"
                  className="block text-[12px] font-semibold text-[#B8BCC6]"
                >
                  Robux Balance
                </label>
                <div className="relative">
                  <RobuxIcon
                    className="w-4 h-4 text-white absolute left-3.5 top-1/2 -translate-y-1/2"
                    customUrl={assets.robuxIconUrl}
                  />
                  <input
                    id="custom-robux-input"
                    type="text"
                    inputMode="numeric"
                    value={balanceInput}
                    onChange={(e) =>
                      setBalanceInput(e.target.value.replace(/[^0-9]/g, ''))
                    }
                    className="w-full h-10 pl-10 pr-3 rounded-xl bg-[#14161A] border border-[#3A3E4A] text-[15px] font-bold text-white focus:outline-none focus:border-[#335FFF]"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[9, 2000, 24000, 67509, 1000000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBalanceInput(String(preset))}
                      className="px-2.5 py-1 rounded-lg bg-[#262932] hover:bg-[#323642] text-[12px] font-bold text-[#E4E6EB] cursor-pointer"
                    >
                      {formatNum(preset)}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  className="w-full h-9 rounded-xl bg-[#335FFF] hover:bg-[#2952E3] text-white text-[13px] font-bold cursor-pointer"
                >
                  Save Robux Balance
                </button>
              </form>

              {/* Sync Roblox Account & Real Friends */}
              <form
                onSubmit={handleSyncProfile}
                className="pt-4 border-t border-[#2A2D36] space-y-2.5"
              >
                <label
                  htmlFor="sync-profile-input"
                  className="block text-[12px] font-semibold text-[#B8BCC6]"
                >
                  Your Roblox Account (fetches real avatar &amp; friends)
                </label>
                <div className="flex gap-2">
                  <input
                    id="sync-profile-input"
                    type="text"
                    placeholder="Roblox username..."
                    value={profileUsernameInput}
                    onChange={(e) => setProfileUsernameInput(e.target.value)}
                    className="flex-1 h-9 px-3 rounded-xl bg-[#14161A] border border-[#3A3E4A] text-[13px] text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
                  />
                  <button
                    type="submit"
                    disabled={isLoadingProfile}
                    className="px-4 h-9 rounded-xl bg-[#2B2E36] hover:bg-[#373B46] text-white text-[13px] font-bold cursor-pointer disabled:opacity-60"
                  >
                    {isLoadingProfile ? '...' : 'Sync'}
                  </button>
                </div>
              </form>

              {/* Quick Add Real Friend */}
              <div className="pt-4 border-t border-[#2A2D36] space-y-2.5">
                <label
                  htmlFor="quick-add-friend"
                  className="block text-[12px] font-semibold text-[#B8BCC6]"
                >
                  Add Real Roblox Friend by Username
                </label>
                <div className="flex gap-2">
                  <input
                    id="quick-add-friend"
                    type="text"
                    placeholder="Friend's Roblox username..."
                    value={quickAddUsername}
                    onChange={(e) => setQuickAddUsername(e.target.value)}
                    className="flex-1 h-9 px-3 rounded-xl bg-[#14161A] border border-[#3A3E4A] text-[13px] text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
                  />
                  <button
                    type="button"
                    onClick={handleQuickAddByUsername}
                    className="px-4 h-9 rounded-xl bg-[#2B2E36] hover:bg-[#373B46] text-white text-[13px] font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* CUSTOM OFFICIAL ICONS (URL OR FILE UPLOAD) */}
              <div className="pt-4 border-t border-[#2A2D36] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[12px] font-bold text-white">
                    <ImageIcon className="w-3.5 h-3.5 text-[#9A9EA9]" />
                    Custom Icons &amp; Logo (Paste URL or Upload PNG/SVG)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAssets(DEFAULT_ASSETS);
                      showToast('Icons reset to default');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A9EA9] hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                </div>

                {[
                  { key: 'logoUrl', label: 'Roblox Wordmark Logo' },
                  { key: 'robuxIconUrl', label: 'Robux Icon' },
                  { key: 'plusIconUrl', label: 'Roblox Plus Icon' },
                  { key: 'entrenchedIconUrl', label: 'Entrenched Decoy Head Icon' },
                ].map((item) => (
                  <div key={item.key} className="space-y-1">
                    <label className="block text-[11px] font-semibold text-[#9A9EA9]">
                      {item.label}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="https://... or upload ->"
                        value={assets[item.key] || ''}
                        onChange={(e) =>
                          setAssets((prev) => ({
                            ...prev,
                            [item.key]: e.target.value,
                            ...(item.key === 'logoUrl' ? { logoInvert: false } : {}),
                          }))
                        }
                        className="flex-1 h-9 px-3 rounded-xl bg-[#14161A] border border-[#3A3E4A] text-[12px] text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
                      />
                      <label className="px-3 h-9 rounded-xl bg-[#2B2E36] hover:bg-[#373B46] text-white text-[12px] font-bold flex items-center justify-center cursor-pointer shrink-0">
                        Upload
                        <input
                          type="file"
                          accept="image/*,.svg"
                          onChange={handleAssetFileUpload(item.key)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                ))}

                {/* Grab real Entrenched Game Pass icon by Roblox Game Pass ID */}
                <div className="space-y-1 pt-1">
                  <label className="block text-[11px] font-semibold text-[#9A9EA9]">
                    Or Fetch Real Game Pass Icon by Roblox Game Pass ID
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Game Pass ID (e.g. 12345678)"
                      value={gamePassInput}
                      onChange={(e) => setGamePassInput(e.target.value)}
                      className="flex-1 h-9 px-3 rounded-xl bg-[#14161A] border border-[#3A3E4A] text-[12px] text-white placeholder:text-[#6B707D] focus:outline-none focus:border-[#335FFF]"
                    />
                    <button
                      type="button"
                      disabled={isLoadingGamePass}
                      onClick={handleFetchGamePass}
                      className="px-3 h-9 rounded-xl bg-[#2B2E36] hover:bg-[#373B46] text-white text-[12px] font-bold cursor-pointer shrink-0 disabled:opacity-60"
                    >
                      {isLoadingGamePass ? '...' : 'Fetch'}
                    </button>
                  </div>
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
            className="w-full max-w-[420px] bg-[#1B1D22] border border-[#2C2F38] rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#2A2D36]">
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
                    className="flex items-center justify-between p-3 rounded-xl bg-[#14161A] border border-[#262932]"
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
                      <RobuxIcon
                        className="w-3.5 h-3.5"
                        customUrl={assets.robuxIconUrl}
                      />
                      <span className="tabular-nums">{formatNum(tx.amount)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {history.length > 0 && (
              <div className="px-4 py-3 border-t border-[#2A2D36] flex justify-end">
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
